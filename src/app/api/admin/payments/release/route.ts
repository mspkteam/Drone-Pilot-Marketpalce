import { NextResponse } from "next/server";
import { requireAdminPermission } from "@/lib/auth/require-admin-permission";
import { listAdminEligiblePayouts } from "@/lib/admin/eligible-payouts";
import { processAdminPendingPayouts } from "@/lib/stripe/escrow";

/**
 * Eligible held escrow rows for selective Run Payouts.
 */
export async function GET() {
  const authResult = await requireAdminPermission("commissions", "runPayouts");
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status },
    );
  }

  try {
    const payouts = await listAdminEligiblePayouts();
    return NextResponse.json({
      payouts,
      count: payouts.length,
      requestedCount: payouts.filter((row) => row.payoutRequestedAt).length,
    });
  } catch (err) {
    console.error("[admin/payments/release GET]", err);
    return NextResponse.json(
      { error: "Could not load eligible payouts." },
      { status: 500 },
    );
  }
}

/**
 * Manual admin run of eligible pilot payouts (held escrow → Connect transfer).
 * Body `{ paymentIds: string[] }` releases only the selected rows.
 * Empty / omitted paymentIds keeps legacy “run all eligible + due auto-releases”.
 */
export async function POST(request: Request) {
  const authResult = await requireAdminPermission("commissions", "runPayouts");
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status },
    );
  }

  let paymentIds: string[] | undefined;
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      const body = (await request.json()) as { paymentIds?: unknown };
      if (Array.isArray(body.paymentIds)) {
        paymentIds = body.paymentIds.filter(
          (id): id is string => typeof id === "string",
        );
      }
    } catch {
      return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
    }
  }

  try {
    const result = await processAdminPendingPayouts(
      paymentIds !== undefined
        ? { paymentIds, includeAutoRelease: false }
        : {},
    );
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
        paymentIds !== undefined
          ? result.notes[0] ??
            "No selected payouts were releasable. Eligible = Stripe held + booking completed + no dispute + pilot Connect ready."
          : parts.length > 0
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
