import { NextResponse } from "next/server";
import { requirePilotSession } from "@/lib/auth/require-pilot";
import { getPilotBackgroundCheck } from "@/lib/background-check/service";
import { isStripeConfigured } from "@/lib/stripe/client";
import { confirmCheckoutSessionForUser } from "@/lib/stripe/webhook";

/** Fulfill background-check Checkout when the pilot returns with session_id. */
export async function POST(request: Request) {
  const authResult = await requirePilotSession();
  if (!authResult.ok) {
    return NextResponse.json({ error: authResult.error }, { status: authResult.status });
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

  const result = await confirmCheckoutSessionForUser(sessionId, authResult.userId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  const check = await getPilotBackgroundCheck(authResult.userId);
  return NextResponse.json({ check });
}
