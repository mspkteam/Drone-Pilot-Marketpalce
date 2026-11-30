/** Shared helpers for Stripe Checkout return URLs and live status polling. */

export type CheckoutReturnKind =
  | "checkout"
  | "payment"
  | "change_order"
  | "setup";

export type CheckoutReturnState = {
  kind: CheckoutReturnKind;
  outcome: "success" | "cancelled";
};

export function parseCheckoutReturn(
  search: string | URLSearchParams,
): CheckoutReturnState | null {
  const params =
    typeof search === "string" ? new URLSearchParams(search) : search;

  for (const kind of ["checkout", "payment", "change_order", "setup"] as const) {
    const value = params.get(kind);
    if (value === "success" || value === "cancelled") {
      return { kind, outcome: value };
    }
  }
  return null;
}

export function checkoutReturnBanner(state: CheckoutReturnState): string {
  if (state.outcome === "cancelled") {
    return "Checkout was cancelled. No charge was made.";
  }
  switch (state.kind) {
    case "setup":
      return "Card saved. Refreshing your payment methods…";
    case "payment":
      return "Payment received. Updating escrow status…";
    case "change_order":
      return "Change-order payment received. Updating booking totals…";
    case "checkout":
    default:
      return "Payment received. Confirming status with Stripe…";
  }
}

/** Human labels for Payment.status in dashboards. */
export function paymentStatusLabel(status: string): string {
  switch (status) {
    case "pending":
      return "Awaiting payment";
    case "held":
      return "In escrow";
    case "held_dispute":
      return "Held — dispute open";
    case "processing":
      return "Processing";
    case "succeeded":
      return "Paid out";
    case "failed":
      return "Payment failed";
    case "refunded":
      return "Refunded";
    default:
      return status;
  }
}

export type PollOptions<T> = {
  load: () => Promise<T>;
  isReady: (value: T) => boolean;
  attempts?: number;
  intervalMs?: number;
  signal?: AbortSignal;
};

/** Poll until `isReady` or attempts exhausted. Returns last value. */
export async function pollUntilReady<T>(
  options: PollOptions<T>,
): Promise<T> {
  const attempts = options.attempts ?? 8;
  const intervalMs = options.intervalMs ?? 2000;
  let last = await options.load();
  if (options.isReady(last)) return last;

  for (let i = 1; i < attempts; i += 1) {
    if (options.signal?.aborted) return last;
    await new Promise((r) => setTimeout(r, intervalMs));
    if (options.signal?.aborted) return last;
    last = await options.load();
    if (options.isReady(last)) return last;
  }
  return last;
}

/** Strip known checkout return params from the current URL (no navigation). */
export function clearCheckoutReturnParams() {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  let changed = false;
  for (const key of ["checkout", "payment", "change_order", "setup", "session_id"]) {
    if (url.searchParams.has(key)) {
      url.searchParams.delete(key);
      changed = true;
    }
  }
  if (changed) {
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
  }
}
