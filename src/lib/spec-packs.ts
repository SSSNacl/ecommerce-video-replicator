/**
 * Output spec packs — product defaults for common ecommerce surfaces.
 * Numeric targets are Remake defaults labeled for orientation; they are not
 * verified against every platform's live official upload rules.
 */

export type SpecPackId = "amazon_main" | "tiktok_reels" | "site_pdp";

export type SpecPack = {
  id: SpecPackId;
  label: string;
  description: string;
  /** Target width in pixels. */
  width: number;
  /** Target height in pixels. */
  height: number;
  /** Human-readable aspect label (e.g. "9:16"). */
  aspectLabel: string;
  /** Max duration in seconds (trim when longer). */
  maxDurationSeconds: number;
  disclaimer: string;
};

export const SPEC_PACKS: Record<SpecPackId, SpecPack> = {
  amazon_main: {
    id: "amazon_main",
    label: "Amazon main video",
    description: "Landscape main-slot style export for marketplace listings.",
    width: 1280,
    height: 720,
    aspectLabel: "16:9",
    maxDurationSeconds: 30,
    disclaimer:
      "Product default (16:9 · 30s cap). Not a live Amazon policy check.",
  },
  tiktok_reels: {
    id: "tiktok_reels",
    label: "TikTok / Reels",
    description: "Vertical short-form style for social feeds.",
    width: 1080,
    height: 1920,
    aspectLabel: "9:16",
    maxDurationSeconds: 15,
    disclaimer:
      "Product default (9:16 · 15s cap). Not verified against live TikTok/Reels rules.",
  },
  site_pdp: {
    id: "site_pdp",
    label: "Site PDP",
    description: "Square crop suited to many product detail pages.",
    width: 1080,
    height: 1080,
    aspectLabel: "1:1",
    maxDurationSeconds: 20,
    disclaimer:
      "Product default (1:1 · 20s cap). Adjust per your storefront if needed.",
  },
};

export const DEFAULT_SPEC_PACK_ID: SpecPackId = "tiktok_reels";

export function listSpecPacks(): SpecPack[] {
  return Object.values(SPEC_PACKS);
}

export function getSpecPack(id: string): SpecPack | undefined {
  if (id in SPEC_PACKS) return SPEC_PACKS[id as SpecPackId];
  return undefined;
}

export function isSpecPackId(id: string): id is SpecPackId {
  return id in SPEC_PACKS;
}
