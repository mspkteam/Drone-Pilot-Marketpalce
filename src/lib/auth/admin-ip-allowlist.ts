import "server-only";

import { headers } from "next/headers";
import { getPersistedPlatformConfig } from "@/lib/admin/platform-settings";

function parseAllowlist(detail: string | undefined): string[] {
  if (!detail?.trim()) return [];
  return detail
    .split(/[\n,]+/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export async function getRequestClientIp(): Promise<string | null> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return h.get("x-real-ip")?.trim() || null;
}

/**
 * When enabled, super admins may only use the dashboard/API from listed IPs.
 */
export async function assertSuperAdminIpAllowed(): Promise<
  { ok: true } | { ok: false; error: string }
> {
  const config = await getPersistedPlatformConfig();
  const setting = config.security.find((row) => row.id === "ip-allowlist");
  if (!setting?.enabled) return { ok: true };

  const allow = parseAllowlist(setting.detail);
  if (allow.length === 0) {
    return {
      ok: false,
      error:
        "Super Admin IP allowlist is enabled but empty. Add at least one IP in Configuration → Security.",
    };
  }

  const ip = await getRequestClientIp();
  if (!ip) {
    return {
      ok: false,
      error: "Could not determine client IP for Super Admin allowlist check.",
    };
  }

  if (!allow.includes(ip)) {
    return {
      ok: false,
      error: `Your IP (${ip}) is not on the Super Admin allowlist.`,
    };
  }

  return { ok: true };
}
