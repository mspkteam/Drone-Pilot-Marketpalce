import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { isStripeConfigured } from "@/lib/stripe/client";
import { confirmCheckoutSessionForUser } from "@/lib/stripe/webhook";

/**
 * Safety net when webhooks are delayed/misconfigured: fulfill a paid Checkout
 * Session for the signed-in user using session_id from the success URL.
 */
export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (!isStripeConfigured()) {
    return NextResponse.json({ error: "Stripe is not configured." }, { status: 503 });
  }

  let body: { sessionId?: unknown } = {};
  try {
    body = (await request.json()) as { sessionId?: unknown };
  } catch {
    body = {};
  }
  const sessionId = typeof body.sessionId === "string" ? body.sessionId.trim() : "";
  if (!sessionId) {
    return NextResponse.json({ error: "sessionId is required." }, { status: 400 });
  }

  const result = await confirmCheckoutSessionForUser(sessionId, session.user.id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true });
}
