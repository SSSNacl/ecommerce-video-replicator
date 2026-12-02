import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getJob, publicJob } from "@/lib/jobs/service";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  }

  const { id } = await context.params;
  const job = getJob(id);
  if (!job || job.user_id !== user.id) {
    return NextResponse.json({ error: "Job not found." }, { status: 404 });
  }

  return NextResponse.json({ job: publicJob(job) });
}
