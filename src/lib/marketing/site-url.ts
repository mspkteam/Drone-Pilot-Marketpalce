/**
 * Public marketing / waitlist host (www.remoteairservice.com).
 * Distinct from the Vercel app host used for login, register, and dashboards.
 */
export function getMarketingSiteUrl(): string {
  const env = process.env.NEXT_PUBLIC_MARKETING_URL?.trim();
  if (env) return env.replace(/\/$/, "");
  return "https://www.remoteairservice.com";
}

/** Absolute URL on the marketing site (default: waitlist home). */
export function marketingSiteHref(path = "/"): string {
  const base = getMarketingSiteUrl();
  if (!path || path === "/") return `${base}/`;
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}
