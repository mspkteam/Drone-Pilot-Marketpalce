import type Stripe from "stripe";
import { getEffectiveCommissionRateForPilot } from "@/lib/admin/pilot-rates";
import { calculateCommission } from "@/lib/commission/constants";
import { prisma } from "@/lib/db";
import { sendNotification } from "@/lib/notifications/notify";
import { stripeCardOnlyPaymentIntentParams } from "@/lib/stripe/card-only";
import { getAppBaseUrl, getStripe, isStripeConfigured } from "@/lib/stripe/client";
import {
  embeddedCheckoutBaseParams,
  stripeCheckoutCreateError,
} from "@/lib/stripe/checkout-branding";
import { getStripePublishableKey } from "@/lib/stripe/connect";
import { AUTO_RELEASE_DAYS, STRIPE_CURRENCY } from "@/lib/stripe/config";
import { getOrCreateStripeCustomer } from "@/lib/stripe/customer";
import { computeEscrowAmountsCents, fromCents, toCents } from "@/lib/stripe/money";

const HELD_STATUSES = ["held", "held_dispute"] as const;

function bookingLink(bookingId: string) {
  return { bookingId };
}

/**
 * Called when a client accepts a proposal. Creates the Payment row (status `pending`)
 * that the client then funds via Checkout. Never throws — acceptance must not fail.
 */
export async function ensureEscrowPaymentForBooking(bookingId: string) {
  if (!isStripeConfigured()) return null;
  try {
    const existing = await prisma.payment.findUnique({ where: { bookingId } });
    if (existing) return existing;

    const booking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        clientProfile: { select: { userId: true } },
        pilotProfile: { select: { id: true, userId: true } },
      },
    });
    if (!booking) return null;

    const rate =
      booking.commissionRate ??
      (await getEffectiveCommissionRateForPilot(booking.pilotProfile.id));
    const amounts = computeEscrowAmountsCents(booking.agreedAmount, rate);

    const payment = await prisma.payment.create({
      data: {
        bookingId,
        payerUserId: booking.clientProfile.userId,
        payeeUserId: booking.pilotProfile.userId,
        amountGross: booking.agreedAmount,
        amountNet: fromCents(amounts.pilotNetCents),
        serviceFeeAmount: fromCents(amounts.serviceFeeCents),
        currency: booking.currency,
        provider: "stripe",
        status: "pending",
      },
    });

    await sendNotification({
      userId: booking.clientProfile.userId,
      type: "payment_update",
      title: "Fund your booking",
      body: `Pay $${fromCents(amounts.totalCents).toFixed(2)} (job + 6% service fee) to hold funds in escrow.`,
      payload: bookingLink(bookingId),
      forceEmail: true,
    });
    return payment;
  } catch (err) {
    console.error("[stripe/escrow] ensureEscrowPaymentForBooking failed:", err);
    return null;
  }
}

/** Create a Checkout Session so the client can fund the escrow payment. */
export async function createEscrowCheckout(
  bookingId: string,
  clientUserId: string,
  request?: Request,
): Promise<
  | { ok: true; clientSecret: string; sessionId: string; publishableKey: string }
  | { ok: false; error: string; status: 400 | 404 | 409 | 503 }
> {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      job: { select: { title: true } },
      clientProfile: { select: { userId: true } },
    },
  });
  if (!booking || booking.clientProfile.userId !== clientUserId) {
    return { ok: false, error: "Booking not found.", status: 404 };
  }
  if (["cancelled"].includes(booking.status)) {
    return { ok: false, error: "This booking is cancelled.", status: 400 };
  }

  const payment =
    (await prisma.payment.findUnique({ where: { bookingId } })) ??
    (await ensureEscrowPaymentForBooking(bookingId));
  if (!payment || payment.provider !== "stripe") {
    return { ok: false, error: "No Stripe payment is due for this booking.", status: 400 };
  }
  if (payment.status !== "pending" && payment.status !== "failed") {
    return { ok: false, error: "This booking has already been paid.", status: 409 };
  }

  const publishableKey = getStripePublishableKey();
  if (!publishableKey) {
    return { ok: false, error: "Stripe publishable key is not configured.", status: 503 };
  }

  const stripe = getStripe();
  const customer = await getOrCreateStripeCustomer(clientUserId);
  const jobCents = toCents(payment.amountGross);
  const feeCents = toCents(payment.serviceFeeAmount);
  const base = getAppBaseUrl(request);
  const metadata = {
    kind: "escrow",
    bookingId,
    paymentId: payment.id,
    userId: clientUserId,
  };

  let session;
  try {
    session = await stripe.checkout.sessions.create({
      ...embeddedCheckoutBaseParams(
        `${base}/dashboard/client/bookings/${bookingId}?payment=success&session_id={CHECKOUT_SESSION_ID}`,
        { mode: "payment" },
      ),
    mode: "payment",
    customer,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: STRIPE_CURRENCY,
          unit_amount: jobCents,
          product_data: { name: `Job: ${booking.job.title}` },
        },
      },
      {
        quantity: 1,
        price_data: {
          currency: STRIPE_CURRENCY,
          unit_amount: feeCents,
          product_data: { name: "Service fee (6%)" },
        },
      },
    ],
    payment_intent_data: {
      transfer_group: `booking_${bookingId}`,
        setup_future_usage: "off_session",
      metadata,
    },
    metadata,
  });
  } catch (err) {
    return stripeCheckoutCreateError(err);
  }

  await prisma.payment.update({
    where: { id: payment.id },
    data: { stripeCheckoutSessionId: session.id },
  });
  if (!session.client_secret) {
    return {
      ok: false,
      error: "Stripe did not return an embedded checkout secret.",
      status: 400,
    };
  }
  return {
    ok: true,
    clientSecret: session.client_secret,
    sessionId: session.id,
    publishableKey,
  };
}

type EscrowChargeResult =
  | { ok: true; paid: true }
  | {
      ok: true;
      requiresAction: true;
      clientSecret: string;
      publishableKey: string;
      paymentIntentId: string;
    }
  | { ok: false; error: string; status: 400 | 404 | 409 | 503 };

async function loadEscrowPaymentForClientCharge(
  bookingId: string,
  clientUserId: string,
) {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      job: { select: { title: true } },
      clientProfile: { select: { userId: true } },
    },
  });
  if (!booking || booking.clientProfile.userId !== clientUserId) {
    return { ok: false as const, error: "Booking not found.", status: 404 as const };
  }
  if (booking.status === "cancelled") {
    return { ok: false as const, error: "This booking is cancelled.", status: 400 as const };
  }

  const payment =
    (await prisma.payment.findUnique({ where: { bookingId } })) ??
    (await ensureEscrowPaymentForBooking(bookingId));
  if (!payment || payment.provider !== "stripe") {
    return {
      ok: false as const,
      error: "No Stripe payment is due for this booking.",
      status: 400 as const,
    };
  }
  if (payment.status !== "pending" && payment.status !== "failed") {
    return {
      ok: false as const,
      error: "This booking has already been paid.",
      status: 409 as const,
    };
  }
  return { ok: true as const, booking, payment };
}

/**
 * Charge escrow with a saved Stripe card (on-session).
 * The card is already on the customer — do not set setup_future_usage, or Stripe
 * stores a second copy of the same card. May return requiresAction for 3DS.
 */
export async function chargeEscrowWithSavedCard(
  bookingId: string,
  clientUserId: string,
  paymentMethodId: string,
): Promise<EscrowChargeResult> {
  const loaded = await loadEscrowPaymentForClientCharge(bookingId, clientUserId);
  if (!loaded.ok) return loaded;

  const publishableKey = getStripePublishableKey();
  if (!publishableKey) {
    return { ok: false, error: "Stripe publishable key is not configured.", status: 503 };
  }

  const stripe = getStripe();
  const customer = await getOrCreateStripeCustomer(clientUserId);
  let pm: Stripe.PaymentMethod;
  try {
    pm = await stripe.paymentMethods.retrieve(paymentMethodId);
  } catch {
    return { ok: false, error: "Payment method not found.", status: 404 };
  }
  const owner = typeof pm.customer === "string" ? pm.customer : pm.customer?.id;
  if (owner !== customer) {
    return { ok: false, error: "Payment method not found.", status: 404 };
  }

  const { payment } = loaded;
  const totalCents = toCents(payment.amountGross) + toCents(payment.serviceFeeAmount);
  const metadata = {
    kind: "escrow",
    bookingId,
    paymentId: payment.id,
    userId: clientUserId,
  };

  let pi: Stripe.PaymentIntent;
  try {
    // Card only — Dashboard redirect methods need return_url on confirm:true.
    pi = await stripe.paymentIntents.create(
      {
        amount: totalCents,
        currency: STRIPE_CURRENCY,
        customer,
        payment_method: paymentMethodId,
        confirm: true,
        off_session: false,
        transfer_group: `booking_${bookingId}`,
        metadata,
        ...stripeCardOnlyPaymentIntentParams,
      },
      { idempotencyKey: `escrow_pm_card_${payment.id}_${paymentMethodId}` },
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not charge saved card.";
    return { ok: false, error: message, status: 400 };
  }

  if (pi.status === "succeeded") {
    await finalizeEscrowHeld({
      paymentId: payment.id,
      providerPaymentId: pi.id,
      notify: true,
    });
    return { ok: true, paid: true };
  }

  if (pi.status === "requires_action" && pi.client_secret) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { providerPaymentId: pi.id, status: "processing" },
    });
    return {
      ok: true,
      requiresAction: true,
      clientSecret: pi.client_secret,
      publishableKey,
      paymentIntentId: pi.id,
    };
  }

  return {
    ok: false,
    error: `Payment was not completed (${pi.status}). Try Pay now instead.`,
    status: 400,
  };
}

/** After client-side 3DS on a saved-card PaymentIntent, mark escrow held. */
export async function finalizeEscrowPaymentIntent(
  bookingId: string,
  clientUserId: string,
  paymentIntentId: string,
): Promise<EscrowChargeResult> {
  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: { clientProfile: { select: { userId: true } }, payment: true },
  });
  if (!booking || booking.clientProfile.userId !== clientUserId) {
    return { ok: false, error: "Booking not found.", status: 404 };
  }
  const payment = booking.payment;
  if (!payment || payment.provider !== "stripe") {
    return { ok: false, error: "No Stripe payment is due for this booking.", status: 400 };
  }
  if (["held", "held_dispute", "succeeded"].includes(payment.status)) {
    return { ok: true, paid: true };
  }
  if (!["pending", "failed", "processing"].includes(payment.status)) {
    return { ok: false, error: "This booking cannot accept payment.", status: 409 };
  }

  const stripe = getStripe();
  let pi: Stripe.PaymentIntent;
  try {
    pi = await stripe.paymentIntents.retrieve(paymentIntentId);
  } catch {
    return { ok: false, error: "Payment intent not found.", status: 404 };
  }

  if (pi.metadata?.paymentId !== payment.id || pi.metadata?.bookingId !== bookingId) {
    return { ok: false, error: "Payment intent does not match this booking.", status: 400 };
  }
  if (pi.metadata?.userId !== clientUserId) {
    return { ok: false, error: "Payment intent does not belong to this account.", status: 404 };
  }
  if (pi.status !== "succeeded") {
    return {
      ok: false,
      error: `Payment is not complete yet (${pi.status}).`,
      status: 409,
    };
  }

  await finalizeEscrowHeld({
    paymentId: payment.id,
    providerPaymentId: pi.id,
    notify: true,
  });
  return { ok: true, paid: true };
}

/** Mark escrow payment held (Checkout or PaymentIntent). Idempotent. */
export async function finalizeEscrowHeld(input: {
  paymentId: string;
  providerPaymentId: string | null;
  stripeCheckoutSessionId?: string | null;
  notify?: boolean;
}) {
  const shouldNotify = input.notify !== false;

  const payment = await prisma.payment.findUnique({
    where: { id: input.paymentId },
    include: {
      booking: {
        include: {
          dispute: { select: { status: true } },
          job: { select: { title: true } },
        },
      },
    },
  });
  if (
    !payment ||
    payment.status === "held" ||
    payment.status === "held_dispute" ||
    payment.status === "succeeded"
  ) {
    return;
  }

  const disputeOpen =
    payment.booking.dispute &&
    !["resolved", "closed"].includes(payment.booking.dispute.status);

  // Conditional update prevents double-notify races with webhook + confirm paths.
  const claimed = await prisma.payment.updateMany({
    where: {
      id: payment.id,
      status: { notIn: ["held", "held_dispute", "succeeded", "refunded"] },
    },
    data: {
      status: disputeOpen ? "held_dispute" : "held",
      paidAt: new Date(),
      providerPaymentId: input.providerPaymentId,
      ...(input.stripeCheckoutSessionId
        ? { stripeCheckoutSessionId: input.stripeCheckoutSessionId }
        : {}),
    },
  });
  if (claimed.count === 0) return;

  // Ledger commission while held (collected on release). Never block escrow hold
  // if the ledger write fails — webhook retries would skip notify after claim.
  const booking = await prisma.booking.findUnique({
    where: { id: payment.bookingId },
    select: {
      commissionRate: true,
      pilotProfileId: true,
      status: true,
      job: { select: { title: true } },
    },
  });
  if (booking) {
    try {
      const rate =
        booking.commissionRate ??
        (await getEffectiveCommissionRateForPilot(booking.pilotProfileId));
      const amount = fromCents(
        toCents(payment.amountGross) - toCents(payment.amountNet),
      );
      const existing = await prisma.commission.findUnique({
        where: { bookingId: payment.bookingId },
        select: { status: true },
      });
      if (existing?.status === "collected") {
        await prisma.commission.update({
          where: { bookingId: payment.bookingId },
          data: { paymentId: payment.id },
        });
      } else {
        await prisma.commission.upsert({
          where: { bookingId: payment.bookingId },
          create: {
            bookingId: payment.bookingId,
            paymentId: payment.id,
            rate,
            amount,
            currency: payment.currency,
            status: "calculated",
          },
          update: {
            paymentId: payment.id,
            rate,
            amount,
            status: "calculated",
          },
        });
      }
    } catch (err) {
      console.error(
        "[stripe/escrow] commission ledger after hold failed",
        payment.id,
        err,
      );
    }
  }

  if (shouldNotify) {
    const title = booking?.job.title ?? payment.booking.job.title;
  await sendNotification({
    userId: payment.payeeUserId,
      type: "payment_update",
    title: "Client funded the booking",
    body: `Funds for "${title}" are held in escrow. You will be paid when the client approves delivery.`,
    payload: bookingLink(payment.bookingId),
      forceEmail: true,
  });
  await sendNotification({
    userId: payment.payerUserId,
      type: "payment_update",
    title: "Payment received",
      body: `Your payment for "${title}" is held in escrow until you approve delivery. Your invoice download link was emailed to you.`,
      payload: { ...bookingLink(payment.bookingId), invoice: true },
      // Client gets the branded invoice_receipt email with download link instead.
      sendEmail: false,
    });
    const { emailJobPaymentInvoice } = await import(
      "@/lib/notifications/invoice-email"
    );
    await emailJobPaymentInvoice(payment.payerUserId, payment.id);
  }

  try {
    const { ensureConversationAfterCheckout } = await import(
      "@/lib/messaging/messaging"
    );
    await ensureConversationAfterCheckout(payment.bookingId);
  } catch (err) {
    console.error("[stripe/escrow] conversation after checkout failed", err);
  }

  // Booking may already be completed (paid late) — keep held for pilot request + admin Run Payouts.
  if ((booking?.status ?? payment.booking.status) === "completed") {
    await notifyPilotHeldEscrowReady(payment.bookingId);
  }
}

/** Webhook: escrow Checkout paid → funds held. */
export async function handleEscrowCheckoutCompleted(
  session: Stripe.Checkout.Session,
  options?: { notify?: boolean },
) {
  const paymentId = session.metadata?.paymentId;
  if (!paymentId || session.payment_status !== "paid") return;

  const piId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : (session.payment_intent?.id ?? null);

  await finalizeEscrowHeld({
    paymentId,
    providerPaymentId: piId,
    stripeCheckoutSessionId: session.id,
    notify: options?.notify !== false,
  });
}

/** Webhook safety net: PaymentIntent succeeded for escrow (saved-card path). */
export async function handleEscrowPaymentIntentSucceeded(
  pi: Stripe.PaymentIntent,
  options?: { notify?: boolean },
) {
  if (pi.metadata?.kind !== "escrow" || !pi.metadata.paymentId) return;
  if (pi.status !== "succeeded") return;
  await finalizeEscrowHeld({
    paymentId: pi.metadata.paymentId,
    providerPaymentId: pi.id,
    notify: options?.notify !== false,
  });
}

/** Dispute opened: pause auto-release. */
export async function markEscrowDisputed(bookingId: string) {
  await prisma.payment.updateMany({
    where: { bookingId, provider: "stripe", status: "held" },
    data: { status: "held_dispute", releaseNote: "Dispute open — release paused." },
  });
}

/** Dispute closed without a payment decision: resume holding. */
export async function clearEscrowDispute(bookingId: string) {
  await prisma.payment.updateMany({
    where: { bookingId, provider: "stripe", status: "held_dispute" },
    data: { status: "held", releaseNote: null },
  });
}

export type ReleaseResult =
  | { released: true; transferId: string }
  | { released: false; reason: string };

/** Transfer pilot net to their Connect account and record commission. */
export async function releaseEscrowForBooking(
  bookingId: string,
): Promise<ReleaseResult> {
  const payment = await prisma.payment.findUnique({
    where: { bookingId },
    include: {
      booking: {
        include: {
          job: { select: { title: true } },
          pilotProfile: {
            select: {
              id: true,
              userId: true,
              stripeConnectAccountId: true,
              stripeConnectStatus: true,
            },
          },
        },
      },
    },
  });
  if (!payment || payment.provider !== "stripe") {
    return { released: false, reason: "No Stripe payment." };
  }
  if (payment.status === "held_dispute") {
    return { released: false, reason: "Dispute open." };
  }
  if (payment.status !== "held") {
    return { released: false, reason: `Payment is ${payment.status}.` };
  }
  if (!payment.providerPaymentId) {
    return { released: false, reason: "Missing payment intent." };
  }

  const pilot = payment.booking.pilotProfile;
  if (!pilot.stripeConnectAccountId || pilot.stripeConnectStatus !== "complete") {
    const note = "Pilot payout account incomplete — funds held.";
    if (payment.releaseNote !== note) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { releaseNote: note },
      });
      await sendNotification({
        userId: pilot.userId,
        type: "payment_update",
        title: "Set up payouts to get paid",
        body: `Your payment for "${payment.booking.job.title}" is held. Complete payout setup, then request release under Payouts.`,
        payload: { ...bookingLink(bookingId), payouts: true },
        forceEmail: true,
      });
    }
    return { released: false, reason: note };
  }

  const stripe = getStripe();
  const pi = await stripe.paymentIntents.retrieve(payment.providerPaymentId);
  const chargeId =
    typeof pi.latest_charge === "string" ? pi.latest_charge : pi.latest_charge?.id;

  const remainingNetCents = Math.max(
    0,
    toCents(payment.amountNet) - toCents(payment.changeOrderReleasedNet ?? 0),
  );
  if (remainingNetCents <= 0) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "succeeded",
        releasedAt: new Date(),
        releaseNote: null,
        payoutRequestedAt: null,
      },
    });
    return { released: true, transferId: payment.stripeTransferId ?? "already_paid" };
  }

  const transfer = await stripe.transfers.create(
    {
      amount: remainingNetCents,
      currency: STRIPE_CURRENCY,
      destination: pilot.stripeConnectAccountId,
      transfer_group: `booking_${bookingId}`,
      ...(chargeId ? { source_transaction: chargeId } : {}),
      metadata: { bookingId, paymentId: payment.id },
    },
    { idempotencyKey: `release_${payment.id}` },
  );

  const rate =
    payment.booking.commissionRate ??
    (await getEffectiveCommissionRateForPilot(pilot.id));
  const commissionAmount = fromCents(
    toCents(payment.amountGross) - toCents(payment.amountNet),
  );

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: "succeeded",
        releasedAt: new Date(),
        stripeTransferId: transfer.id,
        releaseNote: null,
        payoutRequestedAt: null,
      },
    });
    await tx.commission.upsert({
      where: { bookingId },
      create: {
        bookingId,
        paymentId: payment.id,
        rate,
        amount: commissionAmount,
        currency: payment.currency,
        status: "collected",
      },
      update: { paymentId: payment.id, amount: commissionAmount, status: "collected" },
    });
  });

  await sendNotification({
    userId: pilot.userId,
    type: "payment_update",
    title: "Payout sent",
    body: `$${payment.amountNet.toFixed(2)} for "${payment.booking.job.title}" was sent to your payout account.`,
    payload: bookingLink(bookingId),
    forceEmail: true,
  });
  await sendNotification({
    userId: payment.payerUserId,
    type: "payment_update",
    title: "Escrow released",
    body: `Funds for "${payment.booking.job.title}" were released to the pilot.`,
    payload: bookingLink(bookingId),
    forceEmail: true,
  });
  return { released: true, transferId: transfer.id };
}

/**
 * After job completion: tell the pilot funds are held and can be requested under Payouts.
 * Does not transfer — release is pilot request + admin Run Payouts (or day-14 auto-release).
 */
export async function notifyPilotHeldEscrowReady(bookingId: string) {
  const payment = await prisma.payment.findUnique({
    where: { bookingId },
    include: {
      booking: {
        select: {
          status: true,
          job: { select: { title: true } },
          pilotProfile: {
            select: {
              userId: true,
              stripeConnectAccountId: true,
              stripeConnectStatus: true,
            },
          },
        },
      },
    },
  });
  if (!payment || payment.provider !== "stripe" || payment.status !== "held") {
    return;
  }
  if (payment.booking.status !== "completed") return;

  const pilot = payment.booking.pilotProfile;
  const connectReady =
    Boolean(pilot.stripeConnectAccountId) &&
    pilot.stripeConnectStatus === "complete";
  const title = payment.booking.job.title;

  await sendNotification({
    userId: pilot.userId,
    type: "payment_update",
    title: "Earnings ready to request",
    body: connectReady
      ? `Escrow for "${title}" is held. Request release under Payouts so an admin can send it to your Stripe account.`
      : `Escrow for "${title}" is held. Complete payout setup, then request release under Payouts.`,
    payload: { ...bookingLink(bookingId), payouts: true },
    forceEmail: true,
  });
}

/**
 * @deprecated Prefer notify + admin Run Payouts. Kept for rare ops scripts only.
 * After Connect completes, previously auto-released held jobs — that skipped the
 * pilot request queue, so callers should not use this in product flows.
 */
export async function releaseHeldPaymentsForPilot(pilotProfileId: string) {
  const rows = await prisma.payment.findMany({
    where: {
      provider: "stripe",
      status: "held",
      booking: { pilotProfileId, status: "completed" },
    },
    select: { bookingId: true },
  });
  for (const row of rows) {
    try {
      await notifyPilotHeldEscrowReady(row.bookingId);
    } catch (err) {
      console.error("[stripe/escrow] held notify failed", row.bookingId, err);
    }
  }
}

/**
 * Create Checkout for an accepted change order (delta + 6% fee) when escrow is held.
 */
export async function createChangeOrderCheckout(
  changeOrderId: string,
  clientUserId: string,
  request?: Request,
): Promise<
  | { ok: true; clientSecret: string; sessionId: string; publishableKey: string }
  | { ok: false; error: string; status: 400 | 404 | 409 | 503 }
> {
  if (!isStripeConfigured()) {
    return { ok: false, error: "Stripe is not configured.", status: 400 };
  }

  const order = await prisma.bookingChangeOrder.findUnique({
    where: { id: changeOrderId },
    include: {
      booking: {
        include: {
          job: { select: { title: true } },
          clientProfile: { select: { userId: true } },
          payment: true,
        },
      },
    },
  });
  if (!order || order.booking.clientProfile.userId !== clientUserId) {
    return { ok: false, error: "Change order not found.", status: 404 };
  }
  if (order.status !== "accepted") {
    return {
      ok: false,
      error: "Only accepted change orders can be charged.",
      status: 409,
    };
  }
  if (order.chargedAt) {
    return { ok: false, error: "Change order already charged.", status: 409 };
  }

  const payment = order.booking.payment;
  if (!payment || payment.provider !== "stripe") {
    return { ok: false, error: "No Stripe escrow payment for this booking.", status: 400 };
  }
  if (!["held", "held_dispute"].includes(payment.status)) {
    return {
      ok: false,
      error: "Change-order Checkout requires held escrow funds.",
      status: 400,
    };
  }

  const publishableKey = getStripePublishableKey();
  if (!publishableKey) {
    return { ok: false, error: "Stripe publishable key is not configured.", status: 503 };
  }

  const stripe = getStripe();
  const customer = await getOrCreateStripeCustomer(clientUserId);
  const deltaCents = toCents(order.deltaAmount);
  const feeCents = toCents(order.serviceFee);
  const base = getAppBaseUrl(request);
  const metadata = {
    kind: "change_order",
    bookingId: order.bookingId,
    changeOrderId: order.id,
    paymentId: payment.id,
    userId: clientUserId,
  };

  let session;
  try {
    session = await stripe.checkout.sessions.create({
      ...embeddedCheckoutBaseParams(
        `${base}/dashboard/client/bookings/${order.bookingId}?change_order=success&session_id={CHECKOUT_SESSION_ID}`,
        { mode: "payment" },
      ),
      mode: "payment",
      customer,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: STRIPE_CURRENCY,
            unit_amount: deltaCents,
            product_data: {
              name: `Change order: ${order.booking.job.title}`,
            },
          },
        },
        {
          quantity: 1,
          price_data: {
            currency: STRIPE_CURRENCY,
            unit_amount: feeCents,
            product_data: { name: "Service fee (6%) on increase" },
          },
        },
      ],
      payment_intent_data: {
        transfer_group: `booking_${order.bookingId}`,
        metadata,
      },
      metadata,
    });
  } catch (err) {
    return stripeCheckoutCreateError(err);
  }

  await prisma.bookingChangeOrder.update({
    where: { id: order.id },
    data: {
      provider: "stripe",
      stripeCheckoutSessionId: session.id,
    },
  });
  if (!session.client_secret) {
    return {
      ok: false,
      error: "Stripe did not return an embedded checkout secret.",
      status: 400,
    };
  }
  return {
    ok: true,
    clientSecret: session.client_secret,
    sessionId: session.id,
    publishableKey,
  };
}

/** Webhook: change-order Checkout paid → mark charged, bump ledger, Transfer pilot delta. */
export async function handleChangeOrderCheckoutCompleted(
  session: Stripe.Checkout.Session,
  options?: { notify?: boolean },
) {
  const changeOrderId = session.metadata?.changeOrderId;
  if (!changeOrderId || session.payment_status !== "paid") return;
  const shouldNotify = options?.notify !== false;

  const order = await prisma.bookingChangeOrder.findUnique({
    where: { id: changeOrderId },
    include: {
      booking: {
        include: {
          job: { select: { title: true } },
          payment: { include: { commission: true } },
          pilotProfile: {
            select: {
              id: true,
              userId: true,
              stripeConnectAccountId: true,
              stripeConnectStatus: true,
            },
          },
          clientProfile: { select: { userId: true } },
        },
      },
    },
  });
  if (!order || order.chargedAt) return;

  const payment = order.booking.payment;
  if (!payment) return;

  const rate = order.commissionRate;
  const amounts = computeEscrowAmountsCents(order.deltaAmount, rate);
  const newGross =
    Math.round((payment.amountGross + order.deltaAmount) * 100) / 100;
  const newNet =
    Math.round((payment.amountNet + fromCents(amounts.pilotNetCents)) * 100) / 100;
  const newFee =
    Math.round((payment.serviceFeeAmount + order.serviceFee) * 100) / 100;
  const { amount: commissionAmount } = calculateCommission(newGross, rate);

  let transferredDelta = 0;
  const pilot = order.booking.pilotProfile;
  if (
    amounts.pilotNetCents > 0 &&
    pilot.stripeConnectAccountId &&
    pilot.stripeConnectStatus === "complete"
  ) {
    try {
      const stripe = getStripe();
      const piId =
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : (session.payment_intent?.id ?? null);
      let chargeId: string | undefined;
      if (piId) {
        const pi = await stripe.paymentIntents.retrieve(piId);
        chargeId =
          typeof pi.latest_charge === "string"
            ? pi.latest_charge
            : (pi.latest_charge?.id ?? undefined);
      }
      await stripe.transfers.create(
        {
          amount: amounts.pilotNetCents,
          currency: STRIPE_CURRENCY,
          destination: pilot.stripeConnectAccountId,
          transfer_group: `booking_${order.bookingId}`,
          ...(chargeId ? { source_transaction: chargeId } : {}),
          metadata: {
            bookingId: order.bookingId,
            changeOrderId: order.id,
            paymentId: payment.id,
          },
        },
        { idempotencyKey: `change_order_${order.id}` },
      );
      transferredDelta = fromCents(amounts.pilotNetCents);
    } catch (err) {
      console.error("[stripe/escrow] change-order transfer failed", order.id, err);
    }
  }

  const claimed = await prisma.bookingChangeOrder.updateMany({
    where: { id: order.id, chargedAt: null },
    data: {
      status: "charged",
      chargedAt: new Date(),
      provider: "stripe",
      stripeCheckoutSessionId: session.id,
    },
  });
  if (claimed.count === 0) return;

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: {
        amountGross: newGross,
        amountNet: newNet,
        serviceFeeAmount: newFee,
        changeOrderReleasedNet:
          Math.round((payment.changeOrderReleasedNet + transferredDelta) * 100) / 100,
      },
    });
    if (payment.commission) {
      await tx.commission.update({
        where: { id: payment.commission.id },
        data: { amount: commissionAmount, rate },
      });
    }
  });

  if (!shouldNotify) return;

  const title = order.booking.job.title;
  await sendNotification({
    userId: order.booking.clientProfile.userId,
    type: "payment_update",
    title: "Change order paid",
    body: `Your change-order payment for "${title}" was received.`,
    payload: bookingLink(order.bookingId),
    forceEmail: true,
  });
  await sendNotification({
    userId: pilot.userId,
    type: "payment_update",
    title: "Change order funded",
    body: transferredDelta
      ? `Client paid the increase on "${title}". Your share was sent to your payout account.`
      : `Client paid the increase on "${title}". Your share will follow with escrow release.`,
    payload: bookingLink(order.bookingId),
    forceEmail: true,
  });
}

/**
 * Cron helper: email clients at day 7 and day 12 after delivery submit
 * while escrow is still held awaiting approval.
 */
export async function processEscrowApprovalReminders(now = new Date()) {
  const dayMs = 24 * 60 * 60 * 1000;
  const held = await prisma.payment.findMany({
    where: {
      provider: "stripe",
      status: "held",
      booking: {
        dispute: null,
        delivery: { status: "submitted", submittedAt: { not: null } },
      },
    },
    include: {
      booking: {
        include: {
          job: { select: { title: true } },
          delivery: { select: { submittedAt: true } },
          clientProfile: { select: { userId: true } },
        },
      },
    },
  });

  let sent7 = 0;
  let sent12 = 0;
  for (const payment of held) {
    const submittedAt = payment.booking.delivery?.submittedAt;
    if (!submittedAt) continue;
    const ageDays = (now.getTime() - submittedAt.getTime()) / dayMs;
    const title = payment.booking.job.title;
    const userId = payment.booking.clientProfile.userId;
    const payload = bookingLink(payment.bookingId);

    if (ageDays >= 7 && ageDays < AUTO_RELEASE_DAYS && !payment.escrowReminder7SentAt) {
      await sendNotification({
        userId,
        type: "payment_update",
        title: "Reminder: approve delivery",
        body: `Delivery for "${title}" is waiting for your review. If you take no action, delivery is auto-approved in ${Math.max(1, Math.ceil(AUTO_RELEASE_DAYS - ageDays))} day(s) — the pilot then requests payout.`,
        payload,
        forceEmail: true,
      });
      await prisma.payment.update({
        where: { id: payment.id },
        data: { escrowReminder7SentAt: now },
      });
      sent7 += 1;
    }

    if (ageDays >= 12 && ageDays < AUTO_RELEASE_DAYS && !payment.escrowReminder12SentAt) {
      await sendNotification({
        userId,
        type: "payment_update",
        title: "Final reminder: approve delivery",
        body: `Only a few days left to review "${title}". After that, delivery is auto-approved and the pilot can request payout.`,
        payload,
        forceEmail: true,
      });
      await prisma.payment.update({
        where: { id: payment.id },
        data: { escrowReminder12SentAt: now },
      });
      sent12 += 1;
    }
  }
  return { checked: held.length, sent7, sent12 };
}

/**
 * Cron helper: after AUTO_RELEASE_DAYS without client review, auto-approve
 * delivery and complete the booking. Funds stay held — pilot must request
 * payout; admin Run Payouts transfers. Never auto-releases Stripe escrow.
 */
export async function processDueEscrowReleases(now = new Date()) {
  if (!isStripeConfigured()) {
    return { checked: 0, released: 0, skipped: 0, autoApproved: 0 };
  }
  const cutoff = new Date(now.getTime() - AUTO_RELEASE_DAYS * 24 * 60 * 60 * 1000);

  const rows = await prisma.payment.findMany({
    where: {
      provider: "stripe",
      status: "held",
      booking: {
        dispute: null,
        status: { in: ["in_progress", "completed", "confirmed"] },
        delivery: { status: "submitted", submittedAt: { lte: cutoff } },
      },
    },
    include: { booking: { select: { id: true, status: true } } },
  });

  let autoApproved = 0;
  let skipped = 0;
  for (const row of rows) {
    try {
      if (row.booking.status !== "completed") {
        await prisma.bookingDelivery.update({
          where: { bookingId: row.bookingId },
          data: {
            status: "approved",
            reviewedAt: now,
            clientFeedback: `Auto-approved after ${AUTO_RELEASE_DAYS} days.`,
          },
        });
        const { updateBookingStatusForAdmin } = await import("@/lib/admin/bookings");
        await updateBookingStatusForAdmin(row.bookingId, "completed");
        autoApproved += 1;
      }
      // Keep escrow held; notify pilot to request payout (no Stripe transfer).
      await notifyPilotHeldEscrowReady(row.bookingId);
    } catch (err) {
      skipped += 1;
      console.error(
        "[stripe/escrow] day-14 auto-approve failed",
        row.bookingId,
        err,
      );
    }
  }
  return { checked: rows.length, released: 0, skipped, autoApproved };
}

export type AdminPendingPayoutResult = {
  stripeConfigured: boolean;
  checked: number;
  released: number;
  skipped: number;
  autoRelease: { checked: number; released: number; skipped: number };
  completedHeld: { checked: number; released: number; skipped: number };
  notes: string[];
};

/**
 * Admin “Run pending payouts”: transfer only pilot-requested held escrow.
 * Never auto-releases. Day-14 cron only auto-approves delivery.
 */
export type AdminPendingPayoutDiagnostics = {
  stripeHeldIncompleteBooking: number;
  stripePendingUnpaid: number;
  internalLedger: number;
  heldDispute: number;
  heldAwaitingPilotRequest: number;
};

export type ProcessAdminPendingPayoutsOptions = {
  now?: Date;
  /**
   * When set, only these payment IDs are considered (held + completed + Connect).
   * Pilot request is optional for an explicit selection; unscoped runs still require it.
   */
  paymentIds?: string[];
  /** @deprecated Ignored — escrow is never auto-released. */
  includeAutoRelease?: boolean;
};

export async function processAdminPendingPayouts(
  options: ProcessAdminPendingPayoutsOptions | Date = {},
): Promise<AdminPendingPayoutResult & { diagnostics: AdminPendingPayoutDiagnostics }> {
  const opts: ProcessAdminPendingPayoutsOptions =
    options instanceof Date ? { now: options } : options;
  const selectedIds = opts.paymentIds
    ? [...new Set(opts.paymentIds.map((id) => id.trim()).filter(Boolean))]
    : null;

  const notes: string[] = [];
  const emptyDiagnostics: AdminPendingPayoutDiagnostics = {
    stripeHeldIncompleteBooking: 0,
    stripePendingUnpaid: 0,
    internalLedger: 0,
    heldDispute: 0,
    heldAwaitingPilotRequest: 0,
  };

  if (!isStripeConfigured()) {
    return {
      stripeConfigured: false,
      checked: 0,
      released: 0,
      skipped: 0,
      autoRelease: { checked: 0, released: 0, skipped: 0 },
      completedHeld: { checked: 0, released: 0, skipped: 0 },
      notes: ["Stripe is not configured — no payouts processed."],
      diagnostics: emptyDiagnostics,
    };
  }

  if (selectedIds && selectedIds.length === 0) {
    return {
      stripeConfigured: true,
      checked: 0,
      released: 0,
      skipped: 0,
      autoRelease: { checked: 0, released: 0, skipped: 0 },
      completedHeld: { checked: 0, released: 0, skipped: 0 },
      notes: ["No payouts selected."],
      diagnostics: emptyDiagnostics,
    };
  }

  const [
    completedHeld,
    stripeHeldOpen,
    stripePending,
    internalRows,
    disputed,
    awaitingRequest,
  ] = await Promise.all([
    prisma.payment.findMany({
      where: {
        ...(selectedIds ? { id: { in: selectedIds } } : {}),
        provider: "stripe",
        status: "held",
        // Explicit admin selection can release without a pilot request.
        // Unscoped Run Payouts still require pilot request.
        ...(selectedIds ? {} : { payoutRequestedAt: { not: null } }),
        booking: {
          status: "completed",
          OR: [
            { dispute: null },
            { dispute: { status: { in: ["resolved", "closed"] } } },
          ],
        },
      },
      select: { id: true, bookingId: true },
    }),
    prisma.payment.count({
      where: {
        provider: "stripe",
        status: "held",
        booking: { status: { not: "completed" } },
      },
    }),
    prisma.payment.count({
      where: { provider: "stripe", status: "pending" },
    }),
    prisma.payment.count({
      where: { provider: "internal" },
    }),
    prisma.payment.count({
      where: { status: "held_dispute" },
    }),
    prisma.payment.count({
      where: {
        provider: "stripe",
        status: "held",
        payoutRequestedAt: null,
        booking: { status: "completed", dispute: null },
      },
    }),
  ]);

  if (selectedIds && completedHeld.length !== selectedIds.length) {
    notes.push(
      "Some selected payments were skipped — only Stripe held escrow on completed, undisputed bookings can be released (Connect must be ready).",
    );
  }

  const diagnostics: AdminPendingPayoutDiagnostics = {
    stripeHeldIncompleteBooking: stripeHeldOpen,
    stripePendingUnpaid: stripePending,
    internalLedger: internalRows,
    heldDispute: disputed,
    heldAwaitingPilotRequest: awaitingRequest,
  };

  let completedReleased = 0;
  let completedSkipped = 0;
  for (const row of completedHeld) {
    try {
      const result = await releaseEscrowForBooking(row.bookingId);
      if (result.released) completedReleased += 1;
      else {
        completedSkipped += 1;
        if (result.reason) notes.push(`${row.bookingId}: ${result.reason}`);
      }
    } catch (err) {
      completedSkipped += 1;
      console.error("[stripe/escrow] admin release failed", row.bookingId, err);
      notes.push(
        `${row.bookingId}: ${err instanceof Error ? err.message : "Release failed"}`,
      );
    }
  }

  const autoRelease = { checked: 0, released: 0, skipped: 0 };

  if (completedHeld.length === 0) {
    notes.push(
      selectedIds
        ? "None of the selected payments were releasable. Need Stripe held + completed booking + Connect ready."
        : awaitingRequest > 0
          ? `${awaitingRequest} held completed payment(s) await a pilot request — or select them in Run Payouts to release now.`
          : "No held completed payouts ready to release.",
    );
  }

  return {
    stripeConfigured: true,
    checked: completedHeld.length,
    released: completedReleased,
    skipped: completedSkipped,
    autoRelease,
    completedHeld: {
      checked: completedHeld.length,
      released: completedReleased,
      skipped: completedSkipped,
    },
    notes: notes.slice(0, 8),
    diagnostics,
  };
}

/**
 * Dispute resolution for Stripe-held funds: refund client share only.
 * Pilot share stays held as earnings — pilot must Request payout, then admin
 * Run Payouts transfers. Never auto-transfers on dispute resolve.
 * Returns true when handled (caller should skip the internal ledger update).
 */
export async function settleEscrowForDispute(
  bookingId: string,
  split: { pilotAmount: number; clientAmount: number; platformAmount: number },
): Promise<boolean> {
  const payment = await prisma.payment.findUnique({
    where: { bookingId },
    include: {
      booking: {
        include: {
          job: { select: { title: true } },
          pilotProfile: {
            select: { userId: true },
          },
        },
      },
    },
  });
  if (!payment || payment.provider !== "stripe") return false;
  if (!HELD_STATUSES.includes(payment.status as (typeof HELD_STATUSES)[number])) return false;
  if (!payment.providerPaymentId) return false;

  const stripe = getStripe();
  const pilotCents = toCents(split.pilotAmount);
  // Client refund is job-side only — the 6% service fee is never refunded (Terms).
  const clientCents = toCents(split.clientAmount);
  const fullRefund = pilotCents === 0 && split.platformAmount === 0;

  if (clientCents > 0) {
    await stripe.refunds.create(
      {
        payment_intent: payment.providerPaymentId,
        amount: clientCents,
      },
      { idempotencyKey: `dispute_refund_${payment.id}` },
    );
  }

  if (fullRefund || pilotCents <= 0) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "refunded",
        amountNet: 0,
        releasedAt: null,
        stripeTransferId: null,
        payoutRequestedAt: null,
        releaseNote: "Dispute resolved — client refunded; no pilot payout.",
      },
    });
    await prisma.commission.upsert({
      where: { bookingId },
      create: {
        bookingId,
        paymentId: payment.id,
        rate: payment.booking.commissionRate ?? 0,
        amount: 0,
        currency: payment.currency,
        status: "waived",
      },
      update: { amount: 0, status: "waived" },
    });
    return true;
  }

  // Keep escrow held at the resolved pilot net. No Stripe Transfer here.
  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      status: "held",
      amountNet: split.pilotAmount,
      releasedAt: null,
      stripeTransferId: null,
      payoutRequestedAt: null,
      releaseNote:
        "Dispute resolved — pilot share held. Request payout under Payouts.",
    },
  });
  await prisma.commission.upsert({
    where: { bookingId },
    create: {
      bookingId,
      paymentId: payment.id,
      rate: payment.booking.commissionRate ?? 0,
      amount: split.platformAmount,
      currency: payment.currency,
      status: "calculated",
    },
    update: {
      paymentId: payment.id,
      amount: split.platformAmount,
      status: "calculated",
    },
  });

  await sendNotification({
    userId: payment.booking.pilotProfile.userId,
    type: "payment_update",
    title: "Dispute settled — request payout",
    body: `Your share for "${payment.booking.job.title}" is held as earnings. Request payout under Payouts when ready.`,
    payload: { ...bookingLink(bookingId), payouts: true },
    forceEmail: true,
  });

  return true;
}

/** Stripe card chargeback opened against an escrow charge → pause auto-release. */
export async function handleStripeChargeDisputeOpened(
  dispute: Stripe.Dispute,
) {
  const chargeId =
    typeof dispute.charge === "string" ? dispute.charge : dispute.charge?.id;
  if (!chargeId) return;

  const stripe = getStripe();
  const charge = await stripe.charges.retrieve(chargeId);
  const piId =
    typeof charge.payment_intent === "string"
      ? charge.payment_intent
      : charge.payment_intent?.id;
  if (!piId) return;

  const payment = await prisma.payment.findFirst({
    where: {
      provider: "stripe",
      providerPaymentId: piId,
      status: { in: ["held", "held_dispute", "succeeded"] },
    },
    include: {
      booking: {
        include: {
          job: { select: { title: true } },
          clientProfile: { select: { userId: true } },
          pilotProfile: { select: { userId: true } },
        },
      },
    },
  });
  if (!payment) return;

  if (payment.status === "held" || payment.status === "succeeded") {
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "held_dispute",
        releaseNote: `Stripe chargeback ${dispute.id} (${dispute.status}).`,
      },
    });
  }

  const title = payment.booking.job.title;
  await sendNotification({
    userId: payment.booking.clientProfile.userId,
    type: "dispute_update",
    title: "Card chargeback opened",
    body: `Your bank opened a chargeback on "${title}". RAS may hold related funds while Stripe reviews it.`,
    payload: bookingLink(payment.bookingId),
    forceEmail: true,
  });
  await sendNotification({
    userId: payment.booking.pilotProfile.userId,
    type: "dispute_update",
    title: "Payout paused — chargeback",
    body: `A card chargeback was opened on "${title}". Escrow release is paused until it is resolved.`,
    payload: bookingLink(payment.bookingId),
    forceEmail: true,
  });
}

/** Stripe chargeback closed — resume hold or note outcome. */
export async function handleStripeChargeDisputeClosed(
  dispute: Stripe.Dispute,
) {
  const chargeId =
    typeof dispute.charge === "string" ? dispute.charge : dispute.charge?.id;
  if (!chargeId) return;

  const stripe = getStripe();
  const charge = await stripe.charges.retrieve(chargeId);
  const piId =
    typeof charge.payment_intent === "string"
      ? charge.payment_intent
      : charge.payment_intent?.id;
  if (!piId) return;

  const payment = await prisma.payment.findFirst({
    where: { provider: "stripe", providerPaymentId: piId },
  });
  if (!payment || payment.provider !== "stripe") return;

  if (dispute.status === "won") {
    // Funds stay with RAS — resume normal hold if still open.
    if (payment.status === "held_dispute") {
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: "held",
          releaseNote: `Stripe chargeback ${dispute.id} won — hold resumed.`,
        },
      });
    }
    return;
  }

  if (dispute.status === "lost") {
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "refunded",
        releaseNote: `Stripe chargeback ${dispute.id} lost — funds returned to cardholder.`,
      },
    });
  }
}
