import "server-only";

import { prisma } from "@/lib/db";
import {
  applyDiscountAcrossAmounts,
  computeDiscountUsd,
  isDiscountScope,
  normalizePromoCode,
  scopeMatches,
} from "@/lib/discounts/math";
import {
  DISCOUNT_SCOPES,
  type DiscountScope,
  type DiscountType,
} from "@/types/discount-codes";

export type ResolvedDiscountCode = {
  id: string;
  code: string;
  discountType: DiscountType;
  percentOff: number | null;
  amountOffUsd: number | null;
  appliesTo: DiscountScope[];
  productIds: string[];
};

export type DiscountLookupResult =
  | { ok: true; discount: ResolvedDiscountCode }
  | { ok: false; error: string; status: 400 | 404 };

export {
  applyDiscountAcrossAmounts,
  computeDiscountUsd,
  normalizePromoCode,
  scopeMatches,
};

function parseScopes(json: string): DiscountScope[] {
  try {
    const parsed = JSON.parse(json) as unknown;
    if (!Array.isArray(parsed)) return ["all"];
    const scopes = parsed.filter(
      (item): item is DiscountScope =>
        typeof item === "string" &&
        (DISCOUNT_SCOPES as readonly string[]).includes(item),
    );
    return scopes.length > 0 ? scopes : ["all"];
  } catch {
    return ["all"];
  }
}

function parseProductIds(json: string | null | undefined): string[] {
  if (!json?.trim()) return [];
  try {
    const parsed = JSON.parse(json) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

export async function lookupDiscountCode(
  rawCode: string,
  scope: DiscountScope | DiscountScope[],
  options?: { productIds?: string[] },
): Promise<DiscountLookupResult> {
  const code = normalizePromoCode(rawCode);
  if (!code) {
    return { ok: false, error: "Enter a discount code.", status: 400 };
  }

  const row = await prisma.discountCode.findUnique({ where: { code } });
  if (!row || !row.active) {
    return { ok: false, error: "That discount code is invalid or inactive.", status: 404 };
  }

  const now = new Date();
  if (row.startsAt && row.startsAt > now) {
    return { ok: false, error: "That discount code is not active yet.", status: 400 };
  }
  if (row.endsAt && row.endsAt < now) {
    return { ok: false, error: "That discount code has expired.", status: 400 };
  }
  if (
    row.maxRedemptions != null &&
    row.redemptionCount >= row.maxRedemptions
  ) {
    return {
      ok: false,
      error: "That discount code has reached its redemption limit.",
      status: 400,
    };
  }

  const appliesTo = parseScopes(row.appliesToJson);
  const scopes = Array.isArray(scope) ? scope : [scope];
  const matchesAny = scopes.some((s) => scopeMatches(appliesTo, s));
  if (!matchesAny) {
    return {
      ok: false,
      error: "That discount code does not apply to this purchase.",
      status: 400,
    };
  }

  const productIds = parseProductIds(row.productIdsJson);
  if (scopes.includes("shop") && productIds.length > 0) {
    const cartIds = options?.productIds ?? [];
    const hit = cartIds.some((id) => productIds.includes(id));
    if (!hit) {
      return {
        ok: false,
        error: "That discount code does not apply to the items in your cart.",
        status: 400,
      };
    }
  }

  return {
    ok: true,
    discount: {
      id: row.id,
      code: row.code,
      discountType: row.discountType === "fixed" ? "fixed" : "percent",
      percentOff: row.percentOff,
      amountOffUsd: row.amountOffUsd,
      appliesTo,
      productIds,
    },
  };
}

export async function recordDiscountRedemption(discountCodeId: string): Promise<void> {
  if (!discountCodeId) return;
  await prisma.discountCode.updateMany({
    where: { id: discountCodeId },
    data: { redemptionCount: { increment: 1 } },
  });
}

export function parseDiscountScope(value: unknown): DiscountScope | null {
  return typeof value === "string" && isDiscountScope(value) ? value : null;
}
