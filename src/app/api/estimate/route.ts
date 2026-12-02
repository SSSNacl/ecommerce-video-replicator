import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { estimateCost, formatUsdCents } from "@/lib/cost";

const schema = z.object({
  imageCount: z.number().int().min(1).max(20),
});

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

  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "imageCount must be an integer from 1 to 20." },
      { status: 400 },
    );
  }

  const estimate = estimateCost(parsed.data.imageCount);
  return NextResponse.json({
    ...estimate,
    estimatedCostLabel: formatUsdCents(estimate.estimatedCostCents),
  });
}
