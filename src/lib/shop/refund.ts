import { getStripe, isStripeConfigured } from "@/lib/stripe/client";

export type ShopRefundResult =
  | { ok: true; refunded: boolean; note: string }
  | { ok: false; error: string };

/**
 * Refund a paid Uniform Shop order via Stripe PaymentIntent when available.
 * Unpaid orders are a no-op. Demo/local paid orders without a PI are marked
 * refundable in-app only (caller sets paymentStatus).
 */
export async function refundPaidUniformOrder(order: {
  id: string;
  paymentStatus: string;
  stripePaymentIntentId: string | null;
  stripeCheckoutSessionId: string | null;
}): Promise<ShopRefundResult> {
  if (order.paymentStatus === "refunded") {
    return { ok: true, refunded: true, note: "already_refunded" };
  }
  if (order.paymentStatus !== "paid") {
    return { ok: true, refunded: false, note: "no_charge" };
  }

  if (!isStripeConfigured()) {
    return {
      ok: true,
      refunded: true,
      note: "marked_refunded_without_stripe",
    };
  }

  try {
    const stripe = getStripe();
    let paymentIntentId = order.stripePaymentIntentId?.trim() || null;

    if (!paymentIntentId && order.stripeCheckoutSessionId) {
      const session = await stripe.checkout.sessions.retrieve(
        order.stripeCheckoutSessionId,
      );
      paymentIntentId =
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : (session.payment_intent?.id ?? null);
    }

    if (!paymentIntentId) {
      // Paid in-app without a Stripe PI (demo) — allow cancel as refunded.
      return {
        ok: true,
        refunded: true,
        note: "marked_refunded_no_payment_intent",
      };
    }

    await stripe.refunds.create(
      { payment_intent: paymentIntentId },
      { idempotencyKey: `shop_order_refund_${order.id}` },
    );

    return { ok: true, refunded: true, note: "stripe_refunded" };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Stripe refund failed.";
    return {
      ok: false,
      error: `Could not refund this order: ${message}`,
    };
  }
}
