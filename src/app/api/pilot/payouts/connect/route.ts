import { NextResponse } from "next/server";
import { requirePilotSession } from "@/lib/auth/require-pilot";
import { isStripeConfigured } from "@/lib/stripe/client";
import {
  createConnectAccountSession,
  disconnectPilotConnectAccount,
  getStripePublishableKey,
  refreshPilotConnectStatus,
} from "@/lib/stripe/connect";

/** Current payout (Stripe Connect) status. Refreshes from Stripe when an account exists. */
export async function GET() {
  const authResult = await requirePilotSession();
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }
  if (!isStripeConfigured() || !getStripePublishableKey()) {
    return NextResponse.json({
      configured: false,
      status: "not_started",
      accountId: null,
      publishableKey: null,
    });
  }
  const state = await refreshPilotConnectStatus(authResult.userId);
  if (!state) {
    return NextResponse.json({ error: "Pilot profile not found." }, { status: 404 });
  }
  return NextResponse.json({
    configured: true,
    status: state.status,
    accountId: state.accountId,
    publishableKey: getStripePublishableKey(),
  });
}

/**
 * Create / reuse Connect account and return an Account Session client_secret
 * for embedded in-app onboarding (no Stripe-hosted redirect).
 */
export async function POST() {
  const authResult = await requirePilotSession();
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }
  if (!isStripeConfigured() || !getStripePublishableKey()) {
    return NextResponse.json(
      { error: "Stripe is not configured. Payouts require Stripe Connect." },
      { status: 503 },
    );
  }
  try {
    const result = await createConnectAccountSession(authResult.userId);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({
      clientSecret: result.clientSecret,
      accountId: result.accountId,
      publishableKey: getStripePublishableKey(),
    });
  } catch (err) {
    console.error("[pilot/payouts/connect]", err);
    return NextResponse.json(
      { error: "Could not start payout setup. Try again shortly." },
      { status: 502 },
    );
  }
}

/** Disconnect Stripe Connect from this pilot (local unlink). */
export async function DELETE() {
  const authResult = await requirePilotSession();
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
  }
  const result = await disconnectPilotConnectAccount(authResult.userId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({
    ok: true,
    status: result.status,
    accountId: null,
    configured: isStripeConfigured() && Boolean(getStripePublishableKey()),
    publishableKey: getStripePublishableKey(),
  });
}
