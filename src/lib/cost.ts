/**
 * Stub cost model for closed beta. Replace when the official provider
 * publishes pricing. Values are in USD cents.
 */

export const STUB_BASE_COST_CENTS = 120;
export const STUB_PER_IMAGE_CENTS = 15;

export type CostEstimate = {
  estimatedCostCents: number;
  currency: "USD";
  breakdown: {
    baseCents: number;
    imageCents: number;
    imageCount: number;
  };
  note: string;
};

export function estimateCost(imageCount: number): CostEstimate {
  const safeCount = Math.max(1, imageCount);
  const imageCents = STUB_PER_IMAGE_CENTS * safeCount;
  const estimatedCostCents = STUB_BASE_COST_CENTS + imageCents;
  return {
    estimatedCostCents,
    currency: "USD",
    breakdown: {
      baseCents: STUB_BASE_COST_CENTS,
      imageCents,
      imageCount: safeCount,
    },
    note: "Stub estimate for beta. Final provider pricing is not locked yet.",
  };
}

export function formatUsdCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

/** Over-cap jobs must not be submitted. */
export function isWithinSpendCap(
  estimatedCostCents: number,
  spendCapCents: number,
): boolean {
  return estimatedCostCents <= spendCapCents;
}
