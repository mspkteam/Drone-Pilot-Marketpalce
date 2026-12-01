import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { isEmailDeliveryConfigured } from "@/lib/notifications/smtp-config";
import { isStripeConfigured } from "@/lib/stripe/client";

export const dynamic = "force-dynamic";

/**
 * Lightweight liveness + dependency probe for uptime monitors.
 * Does not expose secrets — only configured/not-configured flags.
 */
export async function GET() {
  let database: "ok" | "error" = "ok";
  try {
    await prisma.user.findFirst({ select: { id: true } });
  } catch {
    database = "error";
  }

  const body = {
    ok: database === "ok",
    service: "remote-air-service",
    version: process.env.npm_package_version ?? "0.28.23",
    time: new Date().toISOString(),
    checks: {
      database,
      stripe: isStripeConfigured() ? "configured" : "missing",
      smtp: isEmailDeliveryConfigured() ? "configured" : "missing",
    },
  };

  return NextResponse.json(body, {
    status: database === "ok" ? 200 : 503,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
