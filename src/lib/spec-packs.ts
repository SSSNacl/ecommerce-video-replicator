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
    label: "亚马逊主图视频",
    description: "横版主图位风格导出，适用于多数电商详情页主视频。",
    width: 1280,
    height: 720,
    aspectLabel: "16:9",
    maxDurationSeconds: 30,
    disclaimer:
      "Remake 产品默认（16:9 · 最长 30 秒）。不是亚马逊实时政策校验。",
  },
  tiktok_reels: {
    id: "tiktok_reels",
    label: "TikTok / Reels",
    description: "竖版短视频风格，适用于信息流投放与社媒内容。",
    width: 1080,
    height: 1920,
    aspectLabel: "9:16",
    maxDurationSeconds: 15,
    disclaimer:
      "Remake 产品默认（9:16 · 最长 15 秒）。未对照 TikTok/Reels 实时规则校验。",
  },
  site_pdp: {
    id: "site_pdp",
    label: "独立站 PDP",
    description: "方形裁切，适配许多商品详情页展示位。",
    width: 1080,
    height: 1080,
    aspectLabel: "1:1",
    maxDurationSeconds: 20,
    disclaimer:
      "Remake 产品默认（1:1 · 最长 20 秒）。请按你的店铺实际要求再调整。",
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
