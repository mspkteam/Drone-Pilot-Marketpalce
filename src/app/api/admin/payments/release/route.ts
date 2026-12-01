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

    let message: string;
    if (result.released > 0) {
      message = `Released ${result.released} payout(s) after platform commission. Checked ${result.checked}; skipped ${result.skipped}.`;
    } else if (result.checked > 0) {
      message = `Checked ${result.checked} payment(s); none released (${result.skipped} skipped — often incomplete Connect onboarding).`;
      if (result.notes.length) message += ` ${result.notes[0]}`;
    } else {
      const d = result.diagnostics;
      const parts: string[] = [];
      if (d.stripePendingUnpaid) parts.push(`${d.stripePendingUnpaid} unpaid Stripe`);
      if (d.stripeHeldIncompleteBooking)
        parts.push(`${d.stripeHeldIncompleteBooking} held but booking not completed`);
      if (d.heldDispute) parts.push(`${d.heldDispute} in dispute`);
      if (d.internalLedger) parts.push(`${d.internalLedger} internal ledger`);
      message =
        parts.length > 0
          ? `No releasable escrow right now (${parts.join("; ")}). Eligible = Stripe held + booking completed + no dispute + pilot Connect ready.`
          : "No eligible pending payouts right now.";
    }

    return NextResponse.json({ ok: true, message, ...result });
  } catch (err) {
    console.error("[admin/payments/release]", err);
    return NextResponse.json(
      { error: "Payout run failed." },
      { status: 500 },
    );
  }
}
