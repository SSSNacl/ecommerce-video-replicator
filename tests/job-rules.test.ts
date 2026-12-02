import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "remake-test-"));
process.env.REMAKE_DATA_DIR = tmpRoot;
process.env.MOCK_PROVIDER_DELAY_MS = "50";

const { closeDb, getDb, resetDbForTests } = await import("../src/lib/db");
const { createUser, hashPassword } = await import("../src/lib/auth");
const { saveUpload } = await import("../src/lib/assets");
const {
  createJob,
  getJob,
  requestCancel,
  tickJob,
  updateJob,
} = await import("../src/lib/jobs/service");
const { setVideoProviderForTests } = await import("../src/lib/video/provider");
const { MockVideoProvider } = await import("../src/lib/video/mock-provider");
const { grantCredits, getCredits } = await import("../src/lib/wallet");
const { isWithinSpendCap, estimateCost } = await import("../src/lib/cost");

async function seedUserAndAssets() {
  const user = createUser(
    `user-${Date.now()}@example.com`,
    await hashPassword("password123"),
  );
  const ref = await saveUpload({
    userId: user.id,
    kind: "reference_video",
    filename: "ref.mp4",
    mimeType: "video/mp4",
    data: Buffer.from("fake-video"),
  });
  const img = await saveUpload({
    userId: user.id,
    kind: "product_image",
    filename: "product.png",
    mimeType: "image/png",
    data: Buffer.from("fake-image"),
  });
  return { user, ref, img };
}

describe("job rules", () => {
  beforeEach(() => {
    getDb();
    resetDbForTests(getDb());
    setVideoProviderForTests(new MockVideoProvider({ delayMs: 30 }));
    delete process.env.MOCK_PROVIDER_FORCE_UNKNOWN;
    delete process.env.MOCK_PROVIDER_FORCE_FAIL;
  });

  afterEach(() => {
    closeDb();
  });

  it("same job_id does not create a second job (idempotent)", async () => {
    const { user, ref, img } = await seedUserAndAssets();
    const jobId = "11111111-1111-4111-8111-111111111111";
    const first = createJob({
      jobId,
      userId: user.id,
      referenceAssetId: ref.id,
      productAssetIds: [img.id],
      spendCapCents: 500,
    });
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(first.created).toBe(true);

    const second = createJob({
      jobId,
      userId: user.id,
      referenceAssetId: ref.id,
      productAssetIds: [img.id],
      spendCapCents: 500,
    });
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(second.created).toBe(false);
    expect(second.job.id).toBe(first.job.id);

    const count = getDb()
      .prepare(`SELECT COUNT(*) AS c FROM jobs WHERE id = ?`)
      .get(jobId) as { c: number };
    expect(count.c).toBe(1);
  });

  it("rejects over-cap jobs and does not enqueue", async () => {
    const { user, ref, img } = await seedUserAndAssets();
    const estimate = estimateCost(1);
    expect(isWithinSpendCap(estimate.estimatedCostCents, 1)).toBe(false);

    const result = createJob({
      userId: user.id,
      referenceAssetId: ref.id,
      productAssetIds: [img.id],
      spendCapCents: 1,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe("over_cap");

    const count = getDb()
      .prepare(`SELECT COUNT(*) AS c FROM jobs`)
      .get() as { c: number };
    expect(count.c).toBe(0);
  });

  it("if provider_task_id exists, only polls and does not resubmit", async () => {
    const { user, ref, img } = await seedUserAndAssets();
    const created = createJob({
      userId: user.id,
      referenceAssetId: ref.id,
      productAssetIds: [img.id],
      spendCapCents: 500,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    let submitCount = 0;
    let pollCount = 0;
    setVideoProviderForTests({
      name: "counting-mock",
      async submit() {
        submitCount += 1;
        return { providerTaskId: "existing-task" };
      },
      async getStatus() {
        pollCount += 1;
        return { status: "processing" };
      },
    });

    await tickJob(created.job.id);
    expect(getJob(created.job.id)?.provider_task_id).toBe("existing-task");
    expect(submitCount).toBe(1);

    await tickJob(created.job.id);
    await tickJob(created.job.id);
    expect(submitCount).toBe(1);
    expect(pollCount).toBe(2);
  });

  it("marks unknown on ambiguous provider result and does not auto-retry submit", async () => {
    const { user, ref, img } = await seedUserAndAssets();
    const created = createJob({
      userId: user.id,
      referenceAssetId: ref.id,
      productAssetIds: [img.id],
      spendCapCents: 500,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    let submits = 0;
    setVideoProviderForTests({
      name: "unknown-mock",
      async submit() {
        submits += 1;
        return { providerTaskId: "task-unknown" };
      },
      async getStatus() {
        return {
          status: "unknown",
          errorMessage: "Ambiguous timeout",
        };
      },
    });

    await tickJob(created.job.id);
    await tickJob(created.job.id);
    const job = getJob(created.job.id)!;
    expect(job.status).toBe("unknown");
    expect(submits).toBe(1);

    // Further ticks must not resubmit
    await tickJob(created.job.id);
    expect(submits).toBe(1);
    expect(getJob(created.job.id)?.status).toBe("unknown");
  });

  it("cancel stops local polling and messaging does not claim no provider bill", async () => {
    const { user, ref, img } = await seedUserAndAssets();
    const created = createJob({
      userId: user.id,
      referenceAssetId: ref.id,
      productAssetIds: [img.id],
      spendCapCents: 500,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    updateJob(created.job.id, {
      provider_task_id: "already-started",
      status: "processing",
    });

    const cancelled = requestCancel(created.job.id, user.id);
    expect(cancelled.ok).toBe(true);
    if (!cancelled.ok) return;
    expect(cancelled.job.status).toBe("cancelled");
    expect(cancelled.job.error_message ?? "").toMatch(/may still have been billed/i);
    expect(cancelled.job.error_message ?? "").not.toMatch(/was not billed/i);

    let polled = false;
    setVideoProviderForTests({
      name: "should-not-poll",
      async submit() {
        throw new Error("should not submit");
      },
      async getStatus() {
        polled = true;
        return { status: "processing" };
      },
    });

    await tickJob(created.job.id);
    expect(polled).toBe(false);
    expect(getJob(created.job.id)?.status).toBe("cancelled");
  });

  it("blocks new jobs when credits are exhausted", async () => {
    const { user, ref, img } = await seedUserAndAssets();
    // Drain trial credits without going through jobs
    const db = getDb();
    db.prepare(`UPDATE users SET credits = 0 WHERE id = ?`).run(user.id);
    expect(getCredits(user.id)).toBe(0);

    const result = createJob({
      userId: user.id,
      referenceAssetId: ref.id,
      productAssetIds: [img.id],
      spendCapCents: 500,
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.code).toBe("no_credits");

    grantCredits(user.id, 1);
    const after = createJob({
      userId: user.id,
      referenceAssetId: ref.id,
      productAssetIds: [img.id],
      spendCapCents: 500,
    });
    expect(after.ok).toBe(true);
  });

  it("happy path reaches succeeded with downloadable output asset", async () => {
    const { user, ref, img } = await seedUserAndAssets();
    // Ensure fixture exists for mock copy
    const fixtureDir = path.join(process.cwd(), "data", "fixtures");
    fs.mkdirSync(fixtureDir, { recursive: true });
    const fixture = path.join(fixtureDir, "placeholder.mp4");
    if (!fs.existsSync(fixture)) {
      fs.writeFileSync(fixture, Buffer.from("fake-mp4-bytes"));
    }

    setVideoProviderForTests(new MockVideoProvider({ delayMs: 10 }));

    const created = createJob({
      userId: user.id,
      referenceAssetId: ref.id,
      productAssetIds: [img.id],
      spendCapCents: 500,
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    await tickJob(created.job.id); // submit
    await new Promise((r) => setTimeout(r, 40));
    await tickJob(created.job.id); // poll succeed

    const job = getJob(created.job.id)!;
    expect(job.status).toBe("succeeded");
    expect(job.output_asset_id).toBeTruthy();
    expect(getCredits(user.id)).toBe(1); // started with 2, consumed 1
  });
});
