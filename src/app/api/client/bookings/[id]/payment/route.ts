import { NextResponse } from "next/server";
import { requireClientSession } from "@/lib/auth/require-client";
import { requirePaymentStepUp } from "@/lib/auth/user-2fa";
import { requireOnboardedClient } from "@/lib/client/require-onboarded";
import { getBookingForClient } from "@/lib/bookings/booking";
import { getPaymentForBooking } from "@/lib/payments/payment";
import { isStripeConfigured } from "@/lib/stripe/client";
import {
  chargeEscrowWithSavedCard,
  createEscrowCheckout,
  ensureEscrowPaymentForBooking,
  finalizeEscrowPaymentIntent,
} from "@/lib/stripe/escrow";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const authResult = await requireClientSession();
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status },
    );
  }

  const onboarded = await requireOnboardedClient(authResult.userId);
  if (!onboarded.ok) {
    return NextResponse.json({ error: onboarded.error }, { status: 403 });
  }

  const { id } = await context.params;
  const booking = await getBookingForClient(id, onboarded.profile.id);
  if (!booking) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  if (booking.status !== "cancelled" && isStripeConfigured()) {
    await ensureEscrowPaymentForBooking(id);
  }

  const payment = await getPaymentForBooking(id);
  return NextResponse.json({ payment });
}

/**
 * Fund escrow: Embedded Checkout, charge a saved card, or finalize a 3DS PaymentIntent.
 * Body: { password?, totp?, paymentMethodId?, paymentIntentId? }
 */
export async function POST(request: Request, context: RouteContext) {
  const authResult = await requireClientSession();
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status },
    );
  }

  const onboarded = await requireOnboardedClient(authResult.userId);
  if (!onboarded.ok) {
    return NextResponse.json({ error: onboarded.error }, { status: 403 });
  }

  if (!isStripeConfigured()) {
    return NextResponse.json({ error: "Stripe is not configured." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as {
    password?: string;
    totp?: string;
    paymentMethodId?: string;
    paymentIntentId?: string;
  } | null;

  const stepUp = await requirePaymentStepUp(authResult.userId, {
    password: body?.password,
    totp: body?.totp,
  });
  if (!stepUp.ok) {
    return NextResponse.json(
      {
        error: stepUp.error,
        code: stepUp.code,
        mode: stepUp.mode,
      },
      { status: stepUp.status },
    );
  }

  const { id } = await context.params;
  const booking = await getBookingForClient(id, onboarded.profile.id);
  if (!booking) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  const paymentIntentId = body?.paymentIntentId?.trim();
  if (paymentIntentId) {
    const finalized = await finalizeEscrowPaymentIntent(
      id,
      authResult.userId,
      paymentIntentId,
    );
    if (!finalized.ok) {
      return NextResponse.json(
        { error: finalized.error },
        { status: finalized.status },
      );
    }
    return NextResponse.json({ paid: true });
  }

  const paymentMethodId = body?.paymentMethodId?.trim();
  if (paymentMethodId) {
    const charged = await chargeEscrowWithSavedCard(
      id,
      authResult.userId,
      paymentMethodId,
    );
    if (!charged.ok) {
      return NextResponse.json({ error: charged.error }, { status: charged.status });
    }
    if ("requiresAction" in charged && charged.requiresAction) {
      return NextResponse.json({
        requiresAction: true,
        clientSecret: charged.clientSecret,
        publishableKey: charged.publishableKey,
        paymentIntentId: charged.paymentIntentId,
      });
    }
    return NextResponse.json({ paid: true });
  }

  const checkout = await createEscrowCheckout(id, authResult.userId, request);
  if (!checkout.ok) {
    return NextResponse.json({ error: checkout.error }, { status: checkout.status });
  }
  return NextResponse.json({
    clientSecret: checkout.clientSecret,
    publishableKey: checkout.publishableKey,
    sessionId: checkout.sessionId,
  });
}
