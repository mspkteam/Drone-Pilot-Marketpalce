import { NextResponse } from "next/server";

/**
 * Protect cron routes with CRON_SECRET.
 * In production / Vercel, the secret is required (open cron is rejected).
 * Locally, an unset secret still allows manual curls for convenience.
 */
export function requireCronAuth(
  request: Request,
): { ok: true } | { ok: false; response: NextResponse } {
  const secret = process.env.CRON_SECRET?.trim();
  const isProd =
    process.env.VERCEL_ENV === "production" ||
    process.env.NODE_ENV === "production";

  if (!secret) {
    if (isProd) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "CRON_SECRET is not configured." },
          { status: 503 },
        ),
      };
    }
    return { ok: true };
  }

  const header = request.headers.get("authorization") ?? "";
  if (header !== `Bearer ${secret}`) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { ok: true };
}
