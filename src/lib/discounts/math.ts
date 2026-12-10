import {
  DISCOUNT_SCOPES,
  type DiscountScope,
  type DiscountType,
} from "@/types/discount-codes";

export type DiscountMathInput = {
  discountType: DiscountType;
  percentOff: number | null;
  amountOffUsd: number | null;
  appliesTo: DiscountScope[];
};

export function normalizePromoCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, "-");
}

export function scopeMatches(
  appliesTo: DiscountScope[],
  scope: DiscountScope,
): boolean {
  if (appliesTo.includes("all")) return true;
  return appliesTo.includes(scope);
}

export function isDiscountScope(value: string): value is DiscountScope {
  return (DISCOUNT_SCOPES as readonly string[]).includes(value);
}

/** Compute USD off a single amount. Never exceeds the amount. */
export function computeDiscountUsd(
  discount: Pick<DiscountMathInput, "discountType" | "percentOff" | "amountOffUsd">,
  amountUsd: number,
): number {
  if (!(amountUsd > 0)) return 0;
  if (discount.discountType === "fixed") {
    return Math.min(amountUsd, Math.max(0, Number(discount.amountOffUsd ?? 0)));
  }
  const pct = Math.min(100, Math.max(0, Number(discount.percentOff ?? 0)));
  return Math.round(amountUsd * (pct / 100) * 100) / 100;
}

/**
 * Apply a promo across labeled amounts. Percent discounts hit each matching
 * bucket; fixed discounts consume remaining balance starting with the first
 * matching bucket.
 */
export function applyDiscountAcrossAmounts(
  discount: DiscountMathInput,
  amounts: Array<{ key: string; scope: DiscountScope; amountUsd: number }>,
): { discounted: Record<string, number>; totalOffUsd: number } {
  const discounted: Record<string, number> = {};
  for (const row of amounts) {
    discounted[row.key] = row.amountUsd;
  }

  const matching = amounts.filter((row) =>
    scopeMatches(discount.appliesTo, row.scope),
  );
  if (matching.length === 0) {
    return { discounted, totalOffUsd: 0 };
  }

  let totalOffUsd = 0;

  if (discount.discountType === "percent") {
    for (const row of matching) {
      const off = computeDiscountUsd(discount, row.amountUsd);
      discounted[row.key] = Math.max(0, Math.round((row.amountUsd - off) * 100) / 100);
      totalOffUsd += off;
    }
    return { discounted, totalOffUsd: Math.round(totalOffUsd * 100) / 100 };
  }

  let remaining = Math.max(0, Number(discount.amountOffUsd ?? 0));
  for (const row of matching) {
    if (remaining <= 0) break;
    const off = Math.min(row.amountUsd, remaining);
    discounted[row.key] = Math.max(0, Math.round((row.amountUsd - off) * 100) / 100);
    remaining = Math.round((remaining - off) * 100) / 100;
    totalOffUsd += off;
  }
  return { discounted, totalOffUsd: Math.round(totalOffUsd * 100) / 100 };
}
