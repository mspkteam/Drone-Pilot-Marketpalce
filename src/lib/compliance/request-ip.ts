import { headers } from "next/headers";
import { getClientIp } from "@/lib/security/turnstile";

export async function getRequestIpFromHeaders(): Promise<string | undefined> {
  const h = await headers();
  const cf = h.get("cf-connecting-ip")?.trim();
  if (cf) return cf;
  const forwarded = h.get("x-forwarded-for")?.trim();
  if (!forwarded) return undefined;
  return forwarded.split(",")[0]?.trim() || undefined;
}

export function getRequestIp(request: Request): string | undefined {
  return getClientIp(request);
}
