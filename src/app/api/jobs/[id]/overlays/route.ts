import { NextResponse } from "next/server";
import { brandOverlaysSchema } from "@/lib/brand-overlays";
import { getCurrentUser } from "@/lib/auth";
import { publicJob, updateJobOverlays } from "@/lib/jobs/service";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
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

  const parsed = brandOverlaysSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid brand overlay payload." },
      { status: 400 },
    );
  }

  const { id } = await context.params;
  const result = await updateJobOverlays(id, user.id, parsed.data);
  if (!result.ok) {
    const status =
      result.code === "not_found"
        ? 404
        : result.code === "not_ready"
          ? 409
          : 400;
    return NextResponse.json(
      { error: result.message, code: result.code },
      { status },
    );
  }

  return NextResponse.json({ job: publicJob(result.job) });
}
