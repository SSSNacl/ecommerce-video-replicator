import fs from "node:fs";
import { NextResponse } from "next/server";
import { getAsset } from "@/lib/assets";
import { getCurrentUser } from "@/lib/auth";
import { getJob } from "@/lib/jobs/service";
import { getStorage } from "@/lib/storage";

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

  if (job.status !== "succeeded" || !job.output_asset_id) {
    return NextResponse.json(
      { error: "Output is not ready yet." },
      { status: 409 },
    );
  }

  const asset = getAsset(job.output_asset_id);
  if (!asset) {
    return NextResponse.json({ error: "Output asset missing." }, { status: 404 });
  }

  const abs = getStorage().getAbsolutePath(asset.storage_key);
  if (!fs.existsSync(abs)) {
    return NextResponse.json({ error: "File missing on disk." }, { status: 404 });
  }

  const data = fs.readFileSync(abs);
  return new NextResponse(data, {
    headers: {
      "Content-Type": "video/mp4",
      "Content-Disposition": `attachment; filename="remake-${job.id}.mp4"`,
      "Content-Length": String(data.byteLength),
    },
  });
}
