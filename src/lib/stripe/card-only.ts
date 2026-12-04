import type Stripe from "stripe";

/**
 * Platform payment policy: USD cards only.
 * Dashboard may enable BLIK / Pix / bank / Link — those break saved-card
 * charges (require return_url) and confuse Checkout. Keep every Intent /
 * Checkout session on card.
 */
export const STRIPE_ALLOWED_PAYMENT_METHOD_TYPES = ["card"] as const;

/** Params for PaymentIntent.create / confirm when charging a saved card. */
export const stripeCardOnlyPaymentIntentParams = {
  allowed_payment_method_types: [...STRIPE_ALLOWED_PAYMENT_METHOD_TYPES],
} as const satisfies Pick<
  Stripe.PaymentIntentCreateParams,
  "allowed_payment_method_types"
>;

/** Params for SetupIntent.create (save card). */
export const stripeCardOnlySetupIntentParams = {
  allowed_payment_method_types: [...STRIPE_ALLOWED_PAYMENT_METHOD_TYPES],
} as const satisfies Pick<
  Stripe.SetupIntentCreateParams,
  "allowed_payment_method_types"
>;
