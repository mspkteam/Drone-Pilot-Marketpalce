import { NextResponse } from "next/server";
import { requireCronAuth } from "@/lib/security/cron-auth";
import {
  processDueEscrowReleases,
  processEscrowApprovalReminders,
} from "@/lib/stripe/escrow";

/**
 * Day-7/12 client approval reminders, then day-14 auto-approve delivery
 * (funds stay held until the pilot requests payout).
 * Protect with CRON_SECRET (Authorization: Bearer <secret>).
 */
export async function GET(request: Request) {
  const auth = requireCronAuth(request);
  if (!auth.ok) return auth.response;

  try {
    const reminders = await processEscrowApprovalReminders();
    const result = await processDueEscrowReleases();
    return NextResponse.json({ ok: true, reminders, ...result });
  } catch (err) {
    console.error("[cron/release-payments]", err);
    return NextResponse.json({ error: "Release run failed" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  return GET(request);
}
