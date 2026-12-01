import { NextResponse } from "next/server";
import { processJobUnlockNotifications } from "@/lib/jobs/job-unlock-notifications";
import { requireCronAuth } from "@/lib/security/cron-auth";

/**
 * Alert pilots when grade visibility delay expires for approved jobs.
 * Protect with CRON_SECRET (Authorization: Bearer <secret>).
 */
export async function GET(request: Request) {
  const auth = requireCronAuth(request);
  if (!auth.ok) return auth.response;

  try {
    const result = await processJobUnlockNotifications();
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    console.error("[cron/job-unlock-notifications]", err);
    return NextResponse.json({ error: "Unlock notify run failed" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  return GET(request);
}
