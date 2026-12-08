import { spawn } from "node:child_process";
import fs from "node:fs";
import fsPromises from "node:fs/promises";
import path from "node:path";
import type { BrandOverlays } from "./brand-overlays";
import { logger } from "./logger";
import type { SpecPack } from "./spec-packs";

const FONT_CANDIDATES = [
  "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
  "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
  "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
  "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
];

function resolveFontPath(): string | null {
  for (const candidate of FONT_CANDIDATES) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

function escapeDrawtext(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/:/g, "\\:")
    .replace(/'/g, "\\'")
    .replace(/%/g, "%%")
    .replace(/\n/g, " ");
}

function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn("ffmpeg", ["-y", ...args], {
      stdio: ["ignore", "ignore", "pipe"],
    });
    let stderr = "";
    child.stderr?.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf8");
    });
    child.on("error", (err) => reject(err));
    child.on("close", (code) => {
      if (code === 0) resolve();
      else {
        const tail = stderr.trim().split("\n").slice(-8).join("\n");
        reject(new Error(`ffmpeg exited ${code}: ${tail}`));
      }
    });
  });
}

export async function probeDurationSeconds(videoPath: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const child = spawn(
      "ffprobe",
      [
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        videoPath,
      ],
      { stdio: ["ignore", "pipe", "pipe"] },
    );
    let stdout = "";
    let stderr = "";
    child.stdout?.on("data", (c: Buffer) => {
      stdout += c.toString("utf8");
    });
    child.stderr?.on("data", (c: Buffer) => {
      stderr += c.toString("utf8");
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code !== 0) {
        reject(new Error(`ffprobe failed: ${stderr.trim()}`));
        return;
      }
      const n = Number.parseFloat(stdout.trim());
      resolve(Number.isFinite(n) ? n : 0);
    });
  });
}

export type PostprocessInput = {
  inputPath: string;
  outputPath: string;
  pack: SpecPack;
  overlays: BrandOverlays;
  /** Absolute path to logo image when showLogo is on. */
  logoPath?: string | null;
};

function buildTextFilters(
  pack: SpecPack,
  overlays: BrandOverlays,
  trimmed: number,
  font: string | null,
): string[] {
  const filters: string[] = [];
  if (!font) return filters;

  if (overlays.showCaption && overlays.captionText.trim()) {
    const text = escapeDrawtext(overlays.captionText.trim());
    filters.push(
      `drawtext=fontfile=${font}:text='${text}':fontsize=${Math.round(pack.height * 0.035)}:fontcolor=white:borderw=2:bordercolor=black@0.7:x=(w-text_w)/2:y=h*0.78`,
    );
  }

  if (overlays.showCta && overlays.ctaText.trim()) {
    const text = escapeDrawtext(overlays.ctaText.trim());
    const enableAt = Math.max(0, trimmed - Math.min(2, trimmed));
    filters.push(
      `drawtext=fontfile=${font}:text='${text}':fontsize=${Math.round(pack.height * 0.04)}:fontcolor=white:box=1:boxcolor=black@0.55:boxborderw=12:x=(w-text_w)/2:y=h*0.88:enable='gte(t\\,${enableAt.toFixed(2)})'`,
    );
  }

  return filters;
}

/**
 * Crop/scale to the pack aspect, trim to max duration, then optionally
 * burn logo / caption / end-CTA onto the MP4 via ffmpeg.
 */
export async function applyOutputPackaging(
  input: PostprocessInput,
): Promise<void> {
  const { pack, overlays } = input;
  await fsPromises.mkdir(path.dirname(input.outputPath), { recursive: true });

  const duration = await probeDurationSeconds(input.inputPath);
  const trimmed = Math.min(
    duration > 0 ? duration : pack.maxDurationSeconds,
    pack.maxDurationSeconds,
  );

  const font = resolveFontPath();
  const textFilters = buildTextFilters(pack, overlays, trimmed, font);
  const useLogo =
    overlays.showLogo &&
    Boolean(input.logoPath) &&
    fs.existsSync(input.logoPath!);

  const encodeCommon = [
    "-c:v",
    "libx264",
    "-preset",
    "veryfast",
    "-crf",
    "23",
    "-pix_fmt",
    "yuv420p",
    "-an",
    "-movflags",
    "+faststart",
    input.outputPath,
  ];

  logger.info("postprocess ffmpeg", {
    pack: pack.id,
    width: pack.width,
    height: pack.height,
    trimmed,
    overlays: {
      logo: useLogo,
      caption: overlays.showCaption,
      cta: overlays.showCta,
    },
  });

  if (!useLogo) {
    const vf = [
      `scale=${pack.width}:${pack.height}:force_original_aspect_ratio=increase`,
      `crop=${pack.width}:${pack.height}`,
      ...textFilters,
    ].join(",");

    await runFfmpeg([
      "-i",
      input.inputPath,
      "-t",
      trimmed.toFixed(3),
      "-vf",
      vf,
      ...encodeCommon,
    ]);
    return;
  }

  const logoW = Math.max(64, Math.round(pack.width * 0.14));
  let complex: string;
  if (textFilters.length) {
    complex = `[0:v]scale=${pack.width}:${pack.height}:force_original_aspect_ratio=increase,crop=${pack.width}:${pack.height}[base];[1:v]scale=${logoW}:-1[logo];[base][logo]overlay=24:24[vmid];[vmid]${textFilters.join(",")}[vout]`;
  } else {
    complex = `[0:v]scale=${pack.width}:${pack.height}:force_original_aspect_ratio=increase,crop=${pack.width}:${pack.height}[base];[1:v]scale=${logoW}:-1[logo];[base][logo]overlay=24:24[vout]`;
  }

  await runFfmpeg([
    "-i",
    input.inputPath,
    "-i",
    input.logoPath!,
    "-t",
    trimmed.toFixed(3),
    "-filter_complex",
    complex,
    "-map",
    "[vout]",
    ...encodeCommon,
  ]);
}
