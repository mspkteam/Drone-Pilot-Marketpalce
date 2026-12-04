import type Stripe from "stripe";
import { STRIPE_ALLOWED_PAYMENT_METHOD_TYPES } from "@/lib/stripe/card-only";

/**
 * Embedded Checkout branding (colors / name / shape only).
 * Stripe rejects `logo` and `icon` when `ui_mode` is `embedded_page`.
 */
export const RAS_CHECKOUT_BRANDING: Stripe.Checkout.SessionCreateParams.BrandingSettings =
  {
    background_color: "#12110f",
    button_color: "#d8b339",
    border_style: "rounded",
    display_name: "Remote Air Service",
    font_family: "montserrat",
  };

type EmbeddedBaseOptions = {
  /** Checkout mode — `submit_type` is omitted for setup. */
  mode?: "payment" | "setup" | "subscription";
};

/**
 * Common params for ui_mode embedded_page sessions
 * (Stripe Embedded Checkout quickstart).
 */
export function embeddedCheckoutBaseParams(
  returnUrl: string,
  options?: EmbeddedBaseOptions,
): Pick<
  Stripe.Checkout.SessionCreateParams,
  | "ui_mode"
  | "return_url"
  | "branding_settings"
  | "billing_address_collection"
  | "redirect_on_completion"
  | "submit_type"
> {
  return {
    ui_mode: "embedded_page",
    return_url: returnUrl,
    branding_settings: { ...RAS_CHECKOUT_BRANDING },
    billing_address_collection: "auto",
    // Keep payer on-page when no bank redirect is required so onComplete fires.
    redirect_on_completion: "if_required",
    ...(options?.mode !== "setup" ? { submit_type: "pay" as const } : {}),
    // Card only, in USD. Automatic methods were opening Stripe Link (a code
    // emailed to the account) and a currency picker before the card form.
    allowed_payment_method_types: [...STRIPE_ALLOWED_PAYMENT_METHOD_TYPES],
    wallet_options: { link: { display: "never" } },
    adaptive_pricing: { enabled: false },
  } as Stripe.Checkout.SessionCreateParams;
}

/** Map Stripe / unexpected errors into a safe API result. */
export function stripeCheckoutCreateError(err: unknown): {
  ok: false;
  error: string;
  status: 400 | 503;
} {
  const raw =
    err && typeof err === "object" && "message" in err
      ? String((err as { message: unknown }).message)
      : "Could not start Stripe Checkout.";
  console.error("[stripe/checkout]", raw);
  const cleaned = raw
    .replace(/\s*\[[^\]]*req_[^\]]*\]\s*/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  const safe =
    cleaned.length > 0 &&
    cleaned.length < 240 &&
    !/sk_(live|test)|api[_ ]?key|secret/i.test(cleaned);
  return {
    ok: false,
    error: !safe
      ? "Could not start payment. Please try again."
      : cleaned.includes("logo") || cleaned.includes("icon")
        ? "Checkout branding is misconfigured. Please try again shortly."
        : cleaned,
    status: 400,
  };
}
