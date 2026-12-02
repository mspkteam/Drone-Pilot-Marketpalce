import { NextResponse } from "next/server";
import { requirePilotSession } from "@/lib/auth/require-pilot";
import {
  listPilotPayoutRequestables,
  requestPilotPayouts,
} from "@/lib/pilot/payout-requests";
import { getPilotProfileByUserId, isOnboardingComplete } from "@/lib/pilot/profile";

async function requireOnboardedPilot() {
  const authResult = await requirePilotSession();
  if (!authResult.ok) {
    return { ok: false as const, response: NextResponse.json(
      { error: authResult.error },
      { status: authResult.status },
    ) };
  }

  const profile = await getPilotProfileByUserId(authResult.userId);
  if (!profile || !isOnboardingComplete(profile)) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Complete pilot onboarding first." },
        { status: 403 },
      ),
    };
  }

  return { ok: true as const, userId: authResult.userId };
}

/** List held completed escrow the pilot can request for admin release. */
export async function GET() {
  const gate = await requireOnboardedPilot();
  if (!gate.ok) return gate.response;

  try {
    const data = await listPilotPayoutRequestables(gate.userId);
    return NextResponse.json(data);
  } catch (err) {
    console.error("[pilot/payouts/request GET]", err);
    return NextResponse.json(
      { error: "Could not load payout requests." },
      { status: 500 },
    );
  }
}

/** Pilot requests release of selected held escrow amounts (admin still runs payout). */
export async function POST(request: Request) {
  const gate = await requireOnboardedPilot();
  if (!gate.ok) return gate.response;

  let body: { paymentIds?: unknown };
  try {
    body = (await request.json()) as { paymentIds?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const paymentIds = Array.isArray(body.paymentIds)
    ? body.paymentIds.filter((id): id is string => typeof id === "string")
    : [];

  try {
    const result = await requestPilotPayouts(gate.userId, paymentIds);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    return NextResponse.json({
      ...result,
      message: `Requested payout of $${result.totalAmount.toFixed(2)} ${result.currency} for ${result.requested} mission${result.requested === 1 ? "" : "s"}. An admin will release selected payouts.`,
    });
  } catch (err) {
    console.error("[pilot/payouts/request POST]", err);
    return NextResponse.json(
      { error: "Could not submit payout request." },
      { status: 500 },
    );
  }
}
