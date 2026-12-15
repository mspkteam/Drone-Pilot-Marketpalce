export type StripeKeyMode = "live" | "test" | "unknown" | "missing";

function classifySecretKey(raw: string | undefined): StripeKeyMode {
  const key = raw?.trim() ?? "";
  if (!key || key === "[SENSITIVE]") return "missing";
  if (key.startsWith("sk_live_")) return "live";
  if (key.startsWith("sk_test_")) return "test";
  return "unknown";
}

function classifyPublishableKey(raw: string | undefined): StripeKeyMode {
  const key = raw?.trim() ?? "";
  if (!key || key === "[SENSITIVE]") return "missing";
  if (key.startsWith("pk_live_")) return "live";
  if (key.startsWith("pk_test_")) return "test";
  return "unknown";
}

export function getStripeSecretKeyMode(): StripeKeyMode {
  return classifySecretKey(process.env.STRIPE_SECRET_KEY);
}

export function getStripePublishableKeyMode(): StripeKeyMode {
  return classifyPublishableKey(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);
}

/** Human-readable Stripe integration detail for Admin Configuration. */
export function describeStripeKeyMode(): string {
  const secret = getStripeSecretKeyMode();
  if (secret === "missing") {
    return "Demo payments only — no Stripe keys";
  }

  const publishable = getStripePublishableKeyMode();
  const modeLabel =
    secret === "live"
      ? "LIVE mode"
      : secret === "test"
        ? "TEST mode"
        : "unknown key prefix";

  const webhook = Boolean(process.env.STRIPE_WEBHOOK_SECRET?.trim());
  const mismatch =
    publishable !== "missing" &&
    secret !== "unknown" &&
    publishable !== "unknown" &&
    secret !== publishable;

  const parts = [
    modeLabel,
    webhook
      ? "Checkout, Connect payouts, and webhooks"
      : "Keys present — set STRIPE_WEBHOOK_SECRET for fulfilment",
  ];
  if (mismatch) {
    parts.push("Publishable key mode does not match secret key");
  }

  if (
    secret === "test" &&
    (process.env.VERCEL_ENV === "production" ||
      process.env.NODE_ENV === "production")
  ) {
    parts.push("Production is still on test keys — swap to sk_live_/pk_live_");
  }

  return parts.join(" · ");
}

/** Log once at module use when Production still has test keys. */
export function warnIfProductionUsesStripeTestKeys(): void {
  if (process.env.VERCEL_ENV !== "production") return;
  if (getStripeSecretKeyMode() !== "test") return;
  console.warn(
    "[stripe] Production Vercel is using sk_test_ keys. Replace with sk_live_ / pk_live_ before live transactions.",
  );
}
