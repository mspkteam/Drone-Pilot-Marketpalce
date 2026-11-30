import { NextResponse } from "next/server";
import { requireAdminPermission } from "@/lib/auth/require-admin-permission";
import { processAdminPendingPayouts } from "@/lib/stripe/escrow";

/**
 * Manual admin run of eligible pilot payouts (held escrow → Connect transfer).
 */
export async function POST() {
  const authResult = await requireAdminPermission("commissions", "runPayouts");
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status },
    );
  }

  try {
    const result = await processAdminPendingPayouts();
    if (!result.stripeConfigured) {
      return NextResponse.json(
        {
          error: "Stripe is not configured on this environment.",
          ...result,
        },
        { status: 503 },
      );
    }

    const message =
      result.released === 0
        ? result.checked === 0
          ? "No eligible pending payouts right now."
          : `Checked ${result.checked} payment(s); none released (${result.skipped} skipped — often incomplete Connect onboarding).`
        : `Released ${result.released} payout(s) after platform commission. Checked ${result.checked}; skipped ${result.skipped}.`;

    return NextResponse.json({ ok: true, message, ...result });
  } catch (err) {
    console.error("[admin/payments/release]", err);
    return NextResponse.json(
      { error: "Payout run failed." },
      { status: 500 },
    );
  }
}
