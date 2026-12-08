import { randomUUID } from "node:crypto";
import path from "node:path";
import {
  DEFAULT_BRAND_OVERLAYS,
  mergeBrandOverlays,
  parseBrandOverlays,
  serializeBrandOverlays,
  type BrandOverlays,
} from "../brand-overlays";
import { estimateCost, isWithinSpendCap } from "../cost";
import { getDb, type JobRow, type JobStatus } from "../db";
import { logger } from "../logger";
import { OUTPUTS_DIR } from "../paths";
import { applyOutputPackaging } from "../postprocess";
import {
  DEFAULT_SPEC_PACK_ID,
  getSpecPack,
  isSpecPackId,
  type SpecPackId,
} from "../spec-packs";
import { getStorage } from "../storage";
import { getVideoProvider } from "../video/provider";
import { consumeCredit, hasCredits } from "../wallet";

export type CreateJobInput = {
  jobId?: string;
  userId: string;
  referenceAssetId: string;
  productAssetIds: string[];
  spendCapCents: number;
  specPackId?: string;
  brandOverlays?: Partial<BrandOverlays>;
};

export type CreateJobResult =
  | { ok: true; job: JobRow; created: boolean }
  | { ok: false; code: string; message: string };

function nowIso() {
  return new Date().toISOString();
}

export function getJob(jobId: string): JobRow | undefined {
  return getDb()
    .prepare(`SELECT * FROM jobs WHERE id = ?`)
    .get(jobId) as JobRow | undefined;
}

export function listJobsForUser(userId: string): JobRow[] {
  return getDb()
    .prepare(`SELECT * FROM jobs WHERE user_id = ? ORDER BY created_at DESC`)
    .all(userId) as JobRow[];
}

export function updateJob(
  jobId: string,
  patch: Partial<{
    status: JobStatus;
    provider_task_id: string | null;
    actual_cost_cents: number | null;
    output_asset_id: string | null;
    provider_output_key: string | null;
    brand_overlays_json: string;
    error_message: string | null;
    cancel_requested: number;
  }>,
): JobRow {
  const current = getJob(jobId);
  if (!current) throw new Error(`Job not found: ${jobId}`);

  const next = {
    status: patch.status ?? current.status,
    provider_task_id:
      patch.provider_task_id !== undefined
        ? patch.provider_task_id
        : current.provider_task_id,
    actual_cost_cents:
      patch.actual_cost_cents !== undefined
        ? patch.actual_cost_cents
        : current.actual_cost_cents,
    output_asset_id:
      patch.output_asset_id !== undefined
        ? patch.output_asset_id
        : current.output_asset_id,
    provider_output_key:
      patch.provider_output_key !== undefined
        ? patch.provider_output_key
        : current.provider_output_key,
    brand_overlays_json:
      patch.brand_overlays_json !== undefined
        ? patch.brand_overlays_json
        : current.brand_overlays_json,
    error_message:
      patch.error_message !== undefined
        ? patch.error_message
        : current.error_message,
    cancel_requested:
      patch.cancel_requested !== undefined
        ? patch.cancel_requested
        : current.cancel_requested,
    updated_at: nowIso(),
  };

  getDb()
    .prepare(
      `UPDATE jobs SET
        status = ?,
        provider_task_id = ?,
        actual_cost_cents = ?,
        output_asset_id = ?,
        provider_output_key = ?,
        brand_overlays_json = ?,
        error_message = ?,
        cancel_requested = ?,
        updated_at = ?
       WHERE id = ?`,
    )
    .run(
      next.status,
      next.provider_task_id,
      next.actual_cost_cents,
      next.output_asset_id,
      next.provider_output_key,
      next.brand_overlays_json,
      next.error_message,
      next.cancel_requested,
      next.updated_at,
      jobId,
    );

  return getJob(jobId)!;
}

/**
 * Idempotent create/submit:
 * - Same job_id returns the existing job (no second row).
 * - Over-cap estimates are rejected and never enqueued.
 * - Zero credits block new jobs.
 */
export function createJob(input: CreateJobInput): CreateJobResult {
  const jobId = input.jobId?.trim() || randomUUID();
  const existing = getJob(jobId);
  if (existing) {
    if (existing.user_id !== input.userId) {
      return {
        ok: false,
        code: "job_id_conflict",
        message: "This job_id belongs to another account.",
      };
    }
    logger.info("idempotent job create — returning existing", { jobId });
    return { ok: true, job: existing, created: false };
  }

  if (!input.productAssetIds.length) {
    return {
      ok: false,
      code: "missing_images",
      message: "At least one product image is required.",
    };
  }

  if (!Number.isFinite(input.spendCapCents) || input.spendCapCents < 0) {
    return {
      ok: false,
      code: "invalid_cap",
      message: "spend_cap_cents must be a non-negative number.",
    };
  }

  const specPackId = input.specPackId ?? DEFAULT_SPEC_PACK_ID;
  if (!isSpecPackId(specPackId)) {
    return {
      ok: false,
      code: "invalid_spec_pack",
      message: "Unknown output spec pack.",
    };
  }

  const estimate = estimateCost(input.productAssetIds.length);
  if (!isWithinSpendCap(estimate.estimatedCostCents, input.spendCapCents)) {
    return {
      ok: false,
      code: "over_cap",
      message: `Estimated cost (${estimate.estimatedCostCents}¢) exceeds your spend cap (${input.spendCapCents}¢). Job was not submitted.`,
    };
  }

  if (!hasCredits(input.userId)) {
    return {
      ok: false,
      code: "no_credits",
      message:
        "Trial credits exhausted. Ask a developer to grant credits via the dev endpoint before running more jobs.",
    };
  }

  const db = getDb();
  const ref = db
    .prepare(
      `SELECT * FROM assets WHERE id = ? AND user_id = ? AND kind = 'reference_video'`,
    )
    .get(input.referenceAssetId, input.userId);
  if (!ref) {
    return {
      ok: false,
      code: "invalid_reference",
      message: "Reference video asset not found.",
    };
  }

  for (const assetId of input.productAssetIds) {
    const img = db
      .prepare(
        `SELECT * FROM assets WHERE id = ? AND user_id = ? AND kind = 'product_image'`,
      )
      .get(assetId, input.userId);
    if (!img) {
      return {
        ok: false,
        code: "invalid_image",
        message: `Product image asset not found: ${assetId}`,
      };
    }
  }

  const overlays: BrandOverlays = {
    ...DEFAULT_BRAND_OVERLAYS,
    ...input.brandOverlays,
    logoAssetId: input.brandOverlays?.logoAssetId ?? null,
  };

  if (overlays.logoAssetId) {
    const logo = db
      .prepare(
        `SELECT * FROM assets WHERE id = ? AND user_id = ? AND kind = 'brand_logo'`,
      )
      .get(overlays.logoAssetId, input.userId);
    if (!logo) {
      return {
        ok: false,
        code: "invalid_logo",
        message: "Brand logo asset not found.",
      };
    }
  }

  const created_at = nowIso();
  db.prepare(
    `INSERT INTO jobs (
      id, user_id, status, spend_cap_cents, estimated_cost_cents,
      actual_cost_cents, provider_task_id, reference_asset_id,
      product_asset_ids, output_asset_id, provider_output_key,
      spec_pack_id, brand_overlays_json, error_message, cancel_requested,
      created_at, updated_at
    ) VALUES (?, ?, 'queued', ?, ?, NULL, NULL, ?, ?, NULL, NULL, ?, ?, NULL, 0, ?, ?)`,
  ).run(
    jobId,
    input.userId,
    input.spendCapCents,
    estimate.estimatedCostCents,
    input.referenceAssetId,
    JSON.stringify(input.productAssetIds),
    specPackId,
    serializeBrandOverlays(overlays),
    created_at,
    created_at,
  );

  const job = getJob(jobId)!;
  logger.info("job created", {
    jobId: job.id,
    estimatedCostCents: job.estimated_cost_cents,
    specPackId: job.spec_pack_id,
  });
  return { ok: true, job, created: true };
}

async function resolveLogoPath(
  overlays: BrandOverlays,
  userId: string,
): Promise<string | null> {
  if (!overlays.showLogo || !overlays.logoAssetId) return null;
  const db = getDb();
  const logo = db
    .prepare(
      `SELECT * FROM assets WHERE id = ? AND user_id = ? AND kind = 'brand_logo'`,
    )
    .get(overlays.logoAssetId, userId) as { storage_key: string } | undefined;
  if (!logo) return null;
  return getStorage().getAbsolutePath(logo.storage_key);
}

/**
 * Apply spec pack crop/duration + brand overlays to the provider remake.
 * Writes the downloadable MP4 and returns its storage key + size.
 */
export async function packageJobOutput(job: JobRow): Promise<{
  outputKey: string;
  sizeBytes: number;
}> {
  const pack = getSpecPack(job.spec_pack_id);
  if (!pack) {
    throw new Error(`Unknown spec pack on job: ${job.spec_pack_id}`);
  }

  const storage = getStorage();
  const providerKey =
    job.provider_output_key ?? path.join("outputs", `${job.id}.provider.mp4`);
  const inputPath = storage.getAbsolutePath(providerKey);
  const outputKey = path.join("outputs", `${job.id}.mp4`);
  const outputPath = storage.getAbsolutePath(outputKey);
  const overlays = parseBrandOverlays(job.brand_overlays_json);
  const logoPath = await resolveLogoPath(overlays, job.user_id);

  await applyOutputPackaging({
    inputPath,
    outputPath,
    pack,
    overlays,
    logoPath,
  });

  const st = await import("node:fs/promises").then((fs) => fs.stat(outputPath));
  return { outputKey, sizeBytes: st.size };
}

/**
 * Advance a job one step.
 *
 * Rules:
 * - If provider_task_id exists → poll only (never auto-resubmit).
 * - Unknown provider result → mark unknown, no auto-retry.
 * - Cancel stops local polling only.
 */
export async function tickJob(jobId: string): Promise<JobRow | undefined> {
  const job = getJob(jobId);
  if (!job) return undefined;

  if (job.cancel_requested && job.status !== "succeeded") {
    if (job.status !== "cancelled") {
      return updateJob(jobId, {
        status: "cancelled",
        error_message:
          "Cancelled locally. Polling stopped. The cloud/provider may still have been billed if work already started.",
      });
    }
    return job;
  }

  if (
    job.status === "succeeded" ||
    job.status === "failed" ||
    job.status === "unknown" ||
    job.status === "cancelled"
  ) {
    return job;
  }

  const provider = getVideoProvider();
  const storage = getStorage();
  const db = getDb();

  // Submit once
  if (!job.provider_task_id) {
    const refAsset = db
      .prepare(`SELECT * FROM assets WHERE id = ?`)
      .get(job.reference_asset_id) as { storage_key: string };
    const productIds = JSON.parse(job.product_asset_ids) as string[];
    const productPaths = productIds.map((id) => {
      const a = db
        .prepare(`SELECT * FROM assets WHERE id = ?`)
        .get(id) as { storage_key: string };
      return storage.getAbsolutePath(a.storage_key);
    });

    const providerKey = path.join("outputs", `${job.id}.provider.mp4`);
    const outputPath = storage.getAbsolutePath(providerKey);

    try {
      const { providerTaskId } = await provider.submit({
        jobId: job.id,
        referenceVideoPath: storage.getAbsolutePath(refAsset.storage_key),
        productImagePaths: productPaths,
        outputPath,
      });
      return updateJob(jobId, {
        status: "submitted",
        provider_task_id: providerTaskId,
        provider_output_key: providerKey,
      });
    } catch (err) {
      logger.error("provider submit failed", {
        jobId,
        error: err instanceof Error ? err.message : "unknown",
      });
      return updateJob(jobId, {
        status: "failed",
        error_message: "Provider submit failed.",
      });
    }
  }

  // Poll only — never resubmit when provider_task_id exists
  try {
    const result = await provider.getStatus(job.provider_task_id);
    if (result.status === "queued" || result.status === "processing") {
      return updateJob(jobId, { status: "processing" });
    }

    if (result.status === "unknown") {
      logger.warn("provider returned unknown — no auto-retry", {
        jobId,
        providerTaskId: job.provider_task_id,
      });
      return updateJob(jobId, {
        status: "unknown",
        error_message:
          result.errorMessage ??
          "Provider result is ambiguous. No automatic retry.",
      });
    }

    if (result.status === "failed") {
      return updateJob(jobId, {
        status: "failed",
        error_message: result.errorMessage ?? "Provider reported failure.",
      });
    }

    // succeeded — ensure provider file is under our key, then package
    const providerKey =
      job.provider_output_key ?? path.join("outputs", `${job.id}.provider.mp4`);
    if (!(await storage.exists(providerKey)) && result.outputPath) {
      const abs = storage.getAbsolutePath(providerKey);
      if (result.outputPath !== abs) {
        const fs = await import("node:fs/promises");
        await fs.mkdir(path.dirname(abs), { recursive: true });
        await fs.copyFile(result.outputPath, abs);
      }
    }

    let packaged: { outputKey: string; sizeBytes: number };
    try {
      packaged = await packageJobOutput({
        ...job,
        provider_output_key: providerKey,
      });
    } catch (packErr) {
      logger.error("output packaging failed", {
        jobId,
        error: packErr instanceof Error ? packErr.message : "unknown",
      });
      return updateJob(jobId, {
        status: "failed",
        provider_output_key: providerKey,
        error_message:
          "Remake finished but output packaging (spec pack / overlays) failed.",
      });
    }

    const outputAssetId = randomUUID();
    const created_at = nowIso();
    db.prepare(
      `INSERT INTO assets (id, user_id, kind, storage_key, filename, mime_type, size_bytes, created_at)
       VALUES (?, ?, 'output_video', ?, ?, 'video/mp4', ?, ?)`,
    ).run(
      outputAssetId,
      job.user_id,
      packaged.outputKey,
      `${job.id}.mp4`,
      packaged.sizeBytes,
      created_at,
    );

    consumeCredit(job.user_id);

    return updateJob(jobId, {
      status: "succeeded",
      output_asset_id: outputAssetId,
      provider_output_key: providerKey,
      actual_cost_cents: job.estimated_cost_cents,
      error_message: null,
    });
  } catch (err) {
    // Ambiguous errors become unknown — do not auto-retry
    logger.warn("provider poll ambiguous — marking unknown", {
      jobId,
      error: err instanceof Error ? err.message : "unknown",
    });
    return updateJob(jobId, {
      status: "unknown",
      error_message:
        "Provider poll failed with an ambiguous error. No automatic retry.",
    });
  }
}

/**
 * Update brand overlay settings and re-package the downloadable MP4
 * from the stored provider remake (no provider resubmit).
 */
export async function updateJobOverlays(
  jobId: string,
  userId: string,
  patch: Partial<BrandOverlays>,
): Promise<CreateJobResult> {
  const job = getJob(jobId);
  if (!job || job.user_id !== userId) {
    return { ok: false, code: "not_found", message: "Job not found." };
  }
  if (job.status !== "succeeded" || !job.provider_output_key) {
    return {
      ok: false,
      code: "not_ready",
      message: "Overlays can be updated after a successful remake.",
    };
  }

  const current = parseBrandOverlays(job.brand_overlays_json);
  const next = mergeBrandOverlays(current, patch);

  if (next.logoAssetId) {
    const logo = getDb()
      .prepare(
        `SELECT * FROM assets WHERE id = ? AND user_id = ? AND kind = 'brand_logo'`,
      )
      .get(next.logoAssetId, userId);
    if (!logo) {
      return {
        ok: false,
        code: "invalid_logo",
        message: "Brand logo asset not found.",
      };
    }
  }

  const updated = updateJob(jobId, {
    brand_overlays_json: serializeBrandOverlays(next),
  });

  try {
    const packaged = await packageJobOutput(updated);
    const db = getDb();
    if (updated.output_asset_id) {
      db.prepare(
        `UPDATE assets SET storage_key = ?, size_bytes = ?, filename = ? WHERE id = ?`,
      ).run(
        packaged.outputKey,
        packaged.sizeBytes,
        `${job.id}.mp4`,
        updated.output_asset_id,
      );
    }
    return { ok: true, job: getJob(jobId)!, created: false };
  } catch (err) {
    logger.error("overlay re-package failed", {
      jobId,
      error: err instanceof Error ? err.message : "unknown",
    });
    return {
      ok: false,
      code: "package_failed",
      message: "Failed to apply brand overlays to the remake.",
    };
  }
}

/**
 * Cancel: stop local/backend polling only.
 * Do not claim the cloud/provider was not billed.
 */
export function requestCancel(jobId: string, userId: string): CreateJobResult {
  const job = getJob(jobId);
  if (!job || job.user_id !== userId) {
    return { ok: false, code: "not_found", message: "Job not found." };
  }
  if (
    job.status === "succeeded" ||
    job.status === "failed" ||
    job.status === "cancelled"
  ) {
    return { ok: true, job, created: false };
  }
  const updated = updateJob(jobId, {
    cancel_requested: 1,
    status: "cancelled",
    error_message:
      "Cancelled locally. Polling stopped. The cloud/provider may still have been billed if work already started.",
  });
  return { ok: true, job: updated, created: false };
}

export function listActiveJobIds(): string[] {
  const rows = getDb()
    .prepare(
      `SELECT id FROM jobs
       WHERE status IN ('queued', 'submitted', 'processing')
         AND cancel_requested = 0`,
    )
    .all() as { id: string }[];
  return rows.map((r) => r.id);
}

export function publicJob(job: JobRow) {
  const pack = getSpecPack(job.spec_pack_id);
  return {
    id: job.id,
    status: job.status,
    spendCapCents: job.spend_cap_cents,
    estimatedCostCents: job.estimated_cost_cents,
    actualCostCents: job.actual_cost_cents,
    referenceAssetId: job.reference_asset_id,
    productAssetIds: JSON.parse(job.product_asset_ids) as string[],
    outputAssetId: job.output_asset_id,
    specPackId: (job.spec_pack_id || DEFAULT_SPEC_PACK_ID) as SpecPackId,
    specPack: pack
      ? {
          id: pack.id,
          label: pack.label,
          aspectLabel: pack.aspectLabel,
          width: pack.width,
          height: pack.height,
          maxDurationSeconds: pack.maxDurationSeconds,
          disclaimer: pack.disclaimer,
        }
      : null,
    brandOverlays: parseBrandOverlays(job.brand_overlays_json),
    errorMessage: job.error_message,
    cancelRequested: Boolean(job.cancel_requested),
    // Intentionally omit provider_task_id internals from most UI payloads;
    // expose only a boolean so clients know polling started.
    providerAccepted: Boolean(job.provider_task_id),
    createdAt: job.created_at,
    updatedAt: job.updated_at,
  };
}

// silence unused import warning for OUTPUTS_DIR used conceptually
void OUTPUTS_DIR;
