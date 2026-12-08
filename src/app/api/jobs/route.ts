import { NextResponse } from "next/server";
import { z } from "zod";
import { brandOverlaysSchema } from "@/lib/brand-overlays";
import { getCurrentUser } from "@/lib/auth";
import { createJob, listJobsForUser, publicJob } from "@/lib/jobs/service";
import { kickWorkerOnce } from "@/lib/jobs/worker";
import { isSpecPackId } from "@/lib/spec-packs";

const createSchema = z.object({
  jobId: z.string().uuid().optional(),
  referenceAssetId: z.string().uuid(),
  productAssetIds: z.array(z.string().uuid()).min(1).max(20),
  spendCapCents: z.number().int().min(0).max(1_000_000),
  confirmSpendCap: z.literal(true),
  specPackId: z.string().optional(),
  brandOverlays: brandOverlaysSchema.optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }
  const jobs = listJobsForUser(user.id).map(publicJob);
  return NextResponse.json({ jobs });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error:
          "Provide referenceAssetId, productAssetIds, spendCapCents, and confirmSpendCap: true.",
      },
      { status: 400 },
    );
  }

  if (parsed.data.specPackId && !isSpecPackId(parsed.data.specPackId)) {
    return NextResponse.json(
      { error: "Unknown output spec pack.", code: "invalid_spec_pack" },
      { status: 400 },
    );
  }

  const result = createJob({
    jobId: parsed.data.jobId,
    userId: user.id,
    referenceAssetId: parsed.data.referenceAssetId,
    productAssetIds: parsed.data.productAssetIds,
    spendCapCents: parsed.data.spendCapCents,
    specPackId: parsed.data.specPackId,
    brandOverlays: parsed.data.brandOverlays,
  });

  if (!result.ok) {
    const status =
      result.code === "over_cap" || result.code === "no_credits" ? 402 : 400;
    return NextResponse.json(
      { error: result.message, code: result.code },
      { status },
    );
  }

  if (result.created) {
    void kickWorkerOnce();
  }

  return NextResponse.json(
    { job: publicJob(result.job), created: result.created },
    { status: result.created ? 201 : 200 },
  );
}
