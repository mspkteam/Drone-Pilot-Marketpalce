import type Stripe from "stripe";

/** Shared Embedded Checkout branding aligned with RAS dark aviation UI. */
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
  /** Absolute app origin for branding logo/icon URLs. */
  appOrigin?: string;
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
  const branding: Stripe.Checkout.SessionCreateParams.BrandingSettings = {
    ...RAS_CHECKOUT_BRANDING,
  };

  const origin = options?.appOrigin?.replace(/\/$/, "");
  if (origin) {
    branding.logo = {
      type: "url",
      url: `${origin}/marketing/logo.png`,
    };
    branding.icon = {
      type: "url",
      url: `${origin}/marketing/logo.png`,
    };
  }

  return {
    ui_mode: "embedded_page",
    return_url: returnUrl,
    branding_settings: branding,
    billing_address_collection: "auto",
    // Keep payer on-page when no bank redirect is required so onComplete fires.
    redirect_on_completion: "if_required",
    ...(options?.mode !== "setup" ? { submit_type: "pay" as const } : {}),
  };
}
