import { randomUUID } from "node:crypto";
import path from "node:path";
import { getDb, type AssetRow } from "./db";
import { getStorage } from "./storage";

export type AssetKind =
  | "reference_video"
  | "product_image"
  | "output_video"
  | "brand_logo";

export async function saveUpload(params: {
  userId: string;
  kind: Exclude<AssetKind, "output_video">;
  filename: string;
  mimeType: string;
  data: Buffer;
}): Promise<AssetRow> {
  const id = randomUUID();
  const ext = path.extname(params.filename) || guessExt(params.mimeType);
  const storageKey = path.join("uploads", params.userId, `${id}${ext}`);
  await getStorage().put(storageKey, params.data, params.mimeType);

  const created_at = new Date().toISOString();
  getDb()
    .prepare(
      `INSERT INTO assets (id, user_id, kind, storage_key, filename, mime_type, size_bytes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      params.userId,
      params.kind,
      storageKey,
      params.filename,
      params.mimeType,
      params.data.byteLength,
      created_at,
    );

  return getDb()
    .prepare(`SELECT * FROM assets WHERE id = ?`)
    .get(id) as AssetRow;
}

export function getAsset(id: string): AssetRow | undefined {
  return getDb()
    .prepare(`SELECT * FROM assets WHERE id = ?`)
    .get(id) as AssetRow | undefined;
}

export function publicAsset(asset: AssetRow) {
  return {
    id: asset.id,
    kind: asset.kind,
    filename: asset.filename,
    mimeType: asset.mime_type,
    sizeBytes: asset.size_bytes,
    createdAt: asset.created_at,
  };
}

function guessExt(mime: string): string {
  if (mime.includes("mp4")) return ".mp4";
  if (mime.includes("webm")) return ".webm";
  if (mime.includes("png")) return ".png";
  if (mime.includes("jpeg") || mime.includes("jpg")) return ".jpg";
  if (mime.includes("webp")) return ".webp";
  return "";
}
