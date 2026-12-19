import { NextResponse } from "next/server";
import { publicAsset, saveUpload } from "@/lib/assets";
import { getCurrentUser } from "@/lib/auth";

const MAX_VIDEO_BYTES = 80 * 1024 * 1024;
const MAX_IMAGE_BYTES = 12 * 1024 * 1024;

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录。" }, { status: 401 });
  }

  const form = await request.formData();
  const kindRaw = String(form.get("kind") ?? "");
  const file = form.get("file");

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "请选择文件。" }, { status: 400 });
  }

  if (
    kindRaw !== "reference_video" &&
    kindRaw !== "product_image" &&
    kindRaw !== "brand_logo"
  ) {
    return NextResponse.json(
      {
        error:
          "kind 须为 reference_video、product_image 或 brand_logo。",
      },
      { status: 400 },
    );
  }

  const buf = Buffer.from(await file.arrayBuffer());
  const name = file.name || "upload";
  const lower = name.toLowerCase();
  let mime = file.type || "application/octet-stream";

  // Some clients omit Content-Type; infer from extension.
  if (mime === "application/octet-stream") {
    if (lower.endsWith(".mp4")) mime = "video/mp4";
    else if (lower.endsWith(".webm")) mime = "video/webm";
    else if (lower.endsWith(".mov")) mime = "video/quicktime";
    else if (lower.endsWith(".png")) mime = "image/png";
    else if (lower.endsWith(".jpg") || lower.endsWith(".jpeg"))
      mime = "image/jpeg";
    else if (lower.endsWith(".webp")) mime = "image/webp";
  }

  if (kindRaw === "reference_video") {
    const looksVideo =
      mime.startsWith("video/") ||
      /\.(mp4|webm|mov|m4v)$/i.test(lower);
    if (!looksVideo) {
      return NextResponse.json(
        { error: "参考文件必须是视频。" },
        { status: 400 },
      );
    }
    if (buf.byteLength > MAX_VIDEO_BYTES) {
      return NextResponse.json(
        { error: "参考视频过大（最大 80MB）。" },
        { status: 400 },
      );
    }
  } else {
    const looksImage =
      mime.startsWith("image/") || /\.(png|jpe?g|webp|gif)$/i.test(lower);
    if (!looksImage) {
      return NextResponse.json(
        {
          error:
            kindRaw === "brand_logo"
              ? "品牌 Logo 必须是图片。"
              : "商品素材必须是图片。",
        },
        { status: 400 },
      );
    }
    if (buf.byteLength > MAX_IMAGE_BYTES) {
      return NextResponse.json(
        {
          error:
            kindRaw === "brand_logo"
              ? "品牌 Logo 过大（最大 12MB）。"
              : "商品图过大（最大 12MB）。",
        },
        { status: 400 },
      );
    }
  }

  const asset = await saveUpload({
    userId: user.id,
    kind: kindRaw,
    filename: file.name || "upload",
    mimeType: mime,
    data: buf,
  });

  return NextResponse.json({ asset: publicAsset(asset) }, { status: 201 });
}
