export const PAID_ESCROW_STATUSES = ["held", "held_dispute", "succeeded"] as const;

export function isPaidEscrowStatus(status: string | null | undefined): boolean {
  return PAID_ESCROW_STATUSES.includes(
    status as (typeof PAID_ESCROW_STATUSES)[number],
  );
}

export const ESCROW_CHECKOUT_REQUIRED_ERROR =
  "Checkout is required before this booking can continue.";
