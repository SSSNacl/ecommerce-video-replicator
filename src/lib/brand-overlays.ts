import { z } from "zod";

/** Light post-processing overlays — not a keyframe template editor. */
export type BrandOverlays = {
  logoAssetId: string | null;
  captionText: string;
  ctaText: string;
  showLogo: boolean;
  showCaption: boolean;
  showCta: boolean;
};

export const DEFAULT_BRAND_OVERLAYS: BrandOverlays = {
  logoAssetId: null,
  captionText: "",
  ctaText: "",
  showLogo: false,
  showCaption: false,
  showCta: false,
};

export const brandOverlaysSchema = z.object({
  logoAssetId: z.string().uuid().nullable().optional(),
  captionText: z.string().max(120).optional(),
  ctaText: z.string().max(80).optional(),
  showLogo: z.boolean().optional(),
  showCaption: z.boolean().optional(),
  showCta: z.boolean().optional(),
});

export function parseBrandOverlays(raw: string | null | undefined): BrandOverlays {
  if (!raw) return { ...DEFAULT_BRAND_OVERLAYS };
  try {
    const parsed = JSON.parse(raw) as Partial<BrandOverlays>;
    return {
      logoAssetId:
        typeof parsed.logoAssetId === "string" ? parsed.logoAssetId : null,
      captionText:
        typeof parsed.captionText === "string" ? parsed.captionText : "",
      ctaText: typeof parsed.ctaText === "string" ? parsed.ctaText : "",
      showLogo: Boolean(parsed.showLogo),
      showCaption: Boolean(parsed.showCaption),
      showCta: Boolean(parsed.showCta),
    };
  } catch {
    return { ...DEFAULT_BRAND_OVERLAYS };
  }
}

export function serializeBrandOverlays(overlays: BrandOverlays): string {
  return JSON.stringify(overlays);
}

export function mergeBrandOverlays(
  current: BrandOverlays,
  patch: z.infer<typeof brandOverlaysSchema>,
): BrandOverlays {
  return {
    logoAssetId:
      patch.logoAssetId !== undefined ? patch.logoAssetId : current.logoAssetId,
    captionText:
      patch.captionText !== undefined ? patch.captionText : current.captionText,
    ctaText: patch.ctaText !== undefined ? patch.ctaText : current.ctaText,
    showLogo: patch.showLogo !== undefined ? patch.showLogo : current.showLogo,
    showCaption:
      patch.showCaption !== undefined ? patch.showCaption : current.showCaption,
    showCta: patch.showCta !== undefined ? patch.showCta : current.showCta,
  };
}

export function overlaysNeedWork(overlays: BrandOverlays): boolean {
  return (
    (overlays.showLogo && Boolean(overlays.logoAssetId)) ||
    (overlays.showCaption && overlays.captionText.trim().length > 0) ||
    (overlays.showCta && overlays.ctaText.trim().length > 0)
  );
}
