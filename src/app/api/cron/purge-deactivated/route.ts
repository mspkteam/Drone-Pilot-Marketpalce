import { NextResponse } from "next/server";
import { purgeExpiredDeactivatedAccounts } from "@/lib/account/deactivation";
import { requireCronAuth } from "@/lib/security/cron-auth";

/**
 * Permanently delete users whose reactivation window (platform setting) has ended.
 * Protect with CRON_SECRET (Authorization: Bearer <secret>).
 */
export async function GET(request: Request) {
  const auth = requireCronAuth(request);
  if (!auth.ok) return auth.response;

  try {
    const result = await purgeExpiredDeactivatedAccounts();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[cron/purge-deactivated]", err);
    return NextResponse.json({ error: "Purge failed" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  return GET(request);
}
