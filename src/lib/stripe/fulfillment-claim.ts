import { prisma } from "@/lib/db";

/**
 * Claim exclusive ownership of a Checkout Session fulfillment.
 * Webhook + client confirm-checkout both call the same handler; only the first
 * claimant should send emails / apply side effects that are not otherwise idempotent.
 */
export async function claimCheckoutFulfillment(
  sessionId: string,
): Promise<boolean> {
  if (!sessionId) return false;
  try {
    await prisma.stripeWebhookEvent.create({
      data: {
        id: `fulfill:${sessionId}`,
        type: "checkout.fulfillment",
      },
    });
    return true;
  } catch {
    return false;
  }
}

/** Claim a payment-failure notification so async_failed + PI failed don't double-email. */
export async function claimPaymentFailureNotify(key: string): Promise<boolean> {
  if (!key) return false;
  try {
    await prisma.stripeWebhookEvent.create({
      data: {
        id: `payfail:${key}`,
        type: "payment.failure_notify",
      },
    });
    return true;
  } catch {
    return false;
  }
}
