import type Stripe from "stripe";
import { prisma } from "@/lib/db";
import { payBackgroundCheckDemo } from "@/lib/background-check/service";
import { setPilotInstructorAddon } from "@/lib/membership/instructor-addon";
import { sendNotification } from "@/lib/notifications/notify";
import { payUniformOrder } from "@/lib/shop/shop";
import { setPilotMembershipTier } from "@/lib/subscriptions/subscription";
import { persistClientCardFromCheckoutSession } from "@/lib/stripe/checkout";
import { getStripe } from "@/lib/stripe/client";
import { syncConnectAccount } from "@/lib/stripe/connect";
import {
  claimCheckoutFulfillment,
  claimPaymentFailureNotify,
} from "@/lib/stripe/fulfillment-claim";
import {
  handleChangeOrderCheckoutCompleted,
  handleEscrowCheckoutCompleted,
  handleEscrowPaymentIntentSucceeded,
  handleStripeChargeDisputeClosed,
  handleStripeChargeDisputeOpened,
} from "@/lib/stripe/escrow";

async function notifyPaymentFailed(input: {
  userId?: string | null;
  kind?: string | null;
  bookingId?: string | null;
  orderId?: string | null;
  dedupeKey: string;
  reason: string;
}) {
  if (!input.userId) return;
  const claimed = await claimPaymentFailureNotify(input.dedupeKey);
  if (!claimed) return;

  const kindLabel =
    input.kind === "escrow"
      ? "booking escrow"
      : input.kind === "change_order"
        ? "change order"
        : input.kind === "uniform_order"
          ? "uniform order"
          : input.kind === "membership" || input.kind === "fast_forward"
            ? "membership"
            : input.kind === "instructor"
              ? "instructor add-on"
              : input.kind === "background_check"
                ? "background check"
                : "payment";

  await sendNotification({
    userId: input.userId,
    type: "payment_update",
    title: `Payment failed — ${kindLabel}`,
    body: input.reason,
    payload: {
      ...(input.bookingId ? { bookingId: input.bookingId } : {}),
      ...(input.orderId ? { orderId: input.orderId } : {}),
      ...(input.kind === "membership" || input.kind === "fast_forward"
        ? { membership: true }
        : {}),
      ...(input.kind === "background_check" ? { backgroundCheck: true } : {}),
      ...(input.kind === "instructor" ? { instructor: true } : {}),
    },
    forceEmail: true,
  });
}

/**
 * Client return-path safety net: retrieve a paid Checkout Session and run the
 * same fulfillment as the webhook (idempotent for already-paid records).
 */
export async function confirmCheckoutSessionForUser(
  sessionId: string,
  userId: string,
): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  if (!sessionId.startsWith("cs_")) {
    return { ok: false, error: "Invalid checkout session.", status: 400 };
  }
  const session = await getStripe().checkout.sessions.retrieve(sessionId, {
    expand: ["setup_intent", "payment_intent"],
  });
  if (session.metadata?.userId !== userId) {
    return { ok: false, error: "Checkout session does not belong to this account.", status: 403 };
  }
  const setupComplete =
    session.mode === "setup" && session.status === "complete";
  const paymentComplete =
    session.mode !== "setup" &&
    (session.payment_status === "paid" || session.status === "complete");
  if (!setupComplete && !paymentComplete) {
    return { ok: false, error: "Checkout is not complete yet.", status: 409 };
  }
  await handleCheckoutCompleted(session);
  return { ok: true };
}

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  if (session.mode === "payment" && session.payment_status !== "paid") return;
  // Always fulfill (idempotent). Only the first claimant may send success emails.
  const shouldNotify = await claimCheckoutFulfillment(session.id);

  const meta = session.metadata ?? {};
  const kind = meta.kind;
  const userId = meta.userId;
  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : (session.payment_intent?.id ?? undefined);

  switch (kind) {
    case "membership":
    case "fast_forward": {
      if (!meta.pilotProfileId || !meta.planId) return;
      const result = await setPilotMembershipTier(
        meta.pilotProfileId,
        meta.planId,
        meta.instructorCode || undefined,
        { externalSubscriptionId: session.id },
      );
      if (!result.ok && result.status !== 409) {
        throw new Error(`Membership fulfillment failed: ${result.error}`);
      }
      if (shouldNotify && result.ok && meta.discountCodeId) {
        const { recordDiscountRedemption } = await import("@/lib/discounts/codes");
        await recordDiscountRedemption(meta.discountCodeId);
      }
      // Never email on 409 / second confirm path.
      if (shouldNotify && userId && result.ok) {
        await sendNotification({
          userId,
          type: "payment_update",
          title: kind === "membership" ? "Membership active" : "Grade upgraded",
          body:
            kind === "membership"
              ? "Your payment was received and your membership is active."
              : "Your Fast Forward upgrade payment was received.",
          payload: { membership: true },
          forceEmail: true,
        });
      }
      return;
    }
    case "instructor": {
      if (!meta.pilotProfileId) return;
      const result = await setPilotInstructorAddon(meta.pilotProfileId, true);
      if (!result.ok && result.status !== 409) {
        throw new Error(`Instructor fulfillment failed: ${result.error}`);
      }
      if (shouldNotify && result.ok && meta.discountCodeId) {
        const { recordDiscountRedemption } = await import("@/lib/discounts/codes");
        await recordDiscountRedemption(meta.discountCodeId);
      }
      if (shouldNotify && userId && result.ok) {
        await sendNotification({
          userId,
          type: "payment_update",
          title: "Instructor add-on active",
          body: result.profile.instructorDiscountCode
            ? `Your instructor membership is active. Share code ${result.profile.instructorDiscountCode} with students for 20% off basic membership.`
            : "Your instructor membership is active. Open Students in the sidebar to manage your roster.",
          payload: { instructor: true },
          forceEmail: true,
        });
      }
      return;
    }
    case "background_check": {
      if (!userId) return;
      const result = await payBackgroundCheckDemo(userId, meta.consent === "1", {
        reference: paymentIntentId ?? session.id,
        notify: shouldNotify,
      });
      if (!result.ok && result.status !== 400) {
        throw new Error(`Background check fulfillment failed: ${result.error}`);
      }
      return;
    }
    case "uniform_order": {
      if (!userId || !meta.orderId) return;
      const result = await payUniformOrder(meta.orderId, userId, {
        stripeCheckoutSessionId: session.id,
        stripePaymentIntentId: paymentIntentId,
        notify: shouldNotify,
      });
      if (!result.ok && result.status !== 400) {
        throw new Error(`Uniform order fulfillment failed: ${result.error}`);
      }
      return;
    }
    case "escrow":
      await handleEscrowCheckoutCompleted(session, { notify: shouldNotify });
      if (userId) {
        await persistClientCardFromCheckoutSession(session, userId).catch((err) => {
          console.error("[stripe/webhook] escrow card persist failed", err);
        });
      }
      return;
    case "change_order":
      await handleChangeOrderCheckoutCompleted(session, { notify: shouldNotify });
      return;
    case "client_setup":
      if (userId) {
        await persistClientCardFromCheckoutSession(session, userId);
      }
      return;
    default:
      return;
  }
}

/** Process a verified Stripe event. Idempotent via StripeWebhookEvent. */
export async function processStripeEvent(event: Stripe.Event): Promise<{ duplicate: boolean }> {
  const seen = await prisma.stripeWebhookEvent.findUnique({ where: { id: event.id } });
  if (seen) return { duplicate: true };

  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
      await handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session);
      break;
    case "account.updated":
      await syncConnectAccount(event.data.object as Stripe.Account);
      break;
    case "charge.dispute.created":
      await handleStripeChargeDisputeOpened(event.data.object as Stripe.Dispute);
      break;
    case "charge.dispute.closed":
      await handleStripeChargeDisputeClosed(event.data.object as Stripe.Dispute);
      break;
    case "checkout.session.async_payment_failed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const paymentId = session.metadata?.paymentId;
      if (paymentId) {
        await prisma.payment.updateMany({
          where: { id: paymentId, status: { in: ["pending", "processing"] } },
          data: { status: "failed", releaseNote: "Checkout payment failed." },
        });
      }
      await notifyPaymentFailed({
        userId: session.metadata?.userId,
        kind: session.metadata?.kind,
        bookingId: session.metadata?.bookingId,
        orderId: session.metadata?.orderId,
        dedupeKey:
          session.metadata?.paymentId ||
          session.metadata?.orderId ||
          session.id,
        reason: "Your bank or card issuer declined the payment. You can try again from the dashboard.",
      });
      break;
    }
    case "payment_intent.succeeded": {
      const pi = event.data.object as Stripe.PaymentIntent;
      if (pi.metadata?.kind === "escrow") {
        await handleEscrowPaymentIntentSucceeded(pi, { notify: true });
      }
      break;
    }
    case "payment_intent.payment_failed": {
      const pi = event.data.object as Stripe.PaymentIntent;
      const paymentId = pi.metadata?.paymentId;
      if (paymentId) {
        await prisma.payment.updateMany({
          where: { id: paymentId, status: { in: ["pending", "processing"] } },
          data: { status: "failed", releaseNote: "PaymentIntent failed." },
        });
      } else if (pi.id) {
        await prisma.payment.updateMany({
          where: {
            providerPaymentId: pi.id,
            status: { in: ["pending", "processing"] },
          },
          data: { status: "failed", releaseNote: "PaymentIntent failed." },
        });
      }
      await notifyPaymentFailed({
        userId: pi.metadata?.userId,
        kind: pi.metadata?.kind,
        bookingId: pi.metadata?.bookingId,
        orderId: pi.metadata?.orderId,
        dedupeKey: paymentId || pi.metadata?.orderId || pi.id,
        reason:
          pi.last_payment_error?.message ??
          "Payment failed. Please try another card or contact your bank.",
      });
      break;
    }
    default:
      break;
  }

  await prisma.stripeWebhookEvent
    .create({ data: { id: event.id, type: event.type } })
    .catch(() => undefined);
  return { duplicate: false };
}
