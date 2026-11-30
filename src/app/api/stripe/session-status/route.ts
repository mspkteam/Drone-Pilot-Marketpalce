import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getStripe, isStripeConfigured } from "@/lib/stripe/client";

/**
 * Stripe Embedded Checkout return-page helper (quickstart session-status).
 * GET ?session_id=cs_...
 */
export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!isStripeConfigured()) {
    return NextResponse.json({ error: "Stripe is not configured." }, { status: 503 });
  }

  const sessionId = new URL(request.url).searchParams.get("session_id")?.trim() ?? "";
  if (!sessionId.startsWith("cs_")) {
    return NextResponse.json({ error: "session_id is required." }, { status: 400 });
  }

  const checkout = await getStripe().checkout.sessions.retrieve(sessionId);
  if (checkout.metadata?.userId && checkout.metadata.userId !== session.user.id) {
    return NextResponse.json({ error: "Session does not belong to this account." }, { status: 403 });
  }

  return NextResponse.json({
    status: checkout.status,
    paymentStatus: checkout.payment_status,
    customerEmail: checkout.customer_details?.email ?? null,
    kind: checkout.metadata?.kind ?? null,
  });
}
