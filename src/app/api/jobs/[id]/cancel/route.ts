import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { publicJob, requestCancel } from "@/lib/jobs/service";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const { id } = await context.params;
  const result = requestCancel(id, user.id);
  if (!result.ok) {
    return NextResponse.json({ error: result.message }, { status: 404 });
  }

  return NextResponse.json({
    job: publicJob(result.job),
    notice:
      "Cancel stops local polling only. If the provider already accepted the task, it may still bill.",
  });
}
