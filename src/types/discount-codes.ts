export const DISCOUNT_SCOPES = [
  "all",
  "membership",
  "fast_forward",
  "instructor_addon",
  "shop",
] as const;

export type DiscountScope = (typeof DISCOUNT_SCOPES)[number];

export const DISCOUNT_SCOPE_LABELS: Record<DiscountScope, string> = {
  all: "All eligible purchases",
  membership: "Base membership ($99.99/yr)",
  fast_forward: "Fast Forward upgrades (A-2–A-6)",
  instructor_addon: "Instructor add-on ($199.99/yr)",
  shop: "Uniform Shop products",
};

/** Short title + optional hint for admin form tiles. */
export const DISCOUNT_SCOPE_OPTIONS: Record<
  DiscountScope,
  { title: string; hint?: string }
> = {
  all: { title: "Everything", hint: "Membership, upgrades, instructor, shop" },
  membership: { title: "Base membership", hint: "$99.99 / year" },
  fast_forward: { title: "Fast Forward", hint: "Grade upgrades A-2–A-6" },
  instructor_addon: { title: "Instructor add-on", hint: "$199.99 / year" },
  shop: { title: "Uniform Shop", hint: "Product checkout" },
};

export type DiscountType = "percent" | "fixed";

export type DiscountCodeDto = {
  id: string;
  code: string;
  label: string | null;
  note: string | null;
  discountType: DiscountType;
  percentOff: number | null;
  amountOffUsd: number | null;
  appliesTo: DiscountScope[];
  productIds: string[];
  maxRedemptions: number | null;
  redemptionCount: number;
  startsAt: string | null;
  endsAt: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type DiscountCodeCreateInput = {
  code: string;
  label?: string | null;
  note?: string | null;
  discountType: DiscountType;
  percentOff?: number | null;
  amountOffUsd?: number | null;
  appliesTo: DiscountScope[];
  productIds?: string[];
  maxRedemptions?: number | null;
  startsAt?: string | null;
  endsAt?: string | null;
  active?: boolean;
};

export type DiscountCodeUpdateInput = Partial<DiscountCodeCreateInput>;
