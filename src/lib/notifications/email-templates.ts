const GOLD = "#d8b339";
const BG = "#0c0b09";
const SURFACE = "#16140f";
const BORDER = "#2a2620";
const TEXT = "#f4f1ea";
const MUTED = "#a8a29a";

export type RasEmailContent = {
  subject: string;
  title: string;
  body: string;
  /** Absolute or site-relative CTA path. */
  ctaHref?: string | null;
  ctaLabel?: string;
  eyebrow?: string;
};

function getEmailAppBaseUrl(): string {
  const env =
    process.env.AUTH_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
  if (env) return env.replace(/\/$/, "");
  return "https://www.remoteairservice.com";
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function absoluteHref(href: string | null | undefined, base: string): string | null {
  if (!href) return null;
  if (/^https?:\/\//i.test(href)) return href;
  if (href.startsWith("/")) return `${base}${href}`;
  return `${base}/${href}`;
}

function paragraphsHtml(body: string): string {
  return escapeHtml(body)
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map(
      (p) =>
        `<p style="margin:0 0 14px;font-size:15px;line-height:1.55;color:${MUTED};">${p}</p>`,
    )
    .join("");
}

/** Branded HTML transactional email (dark aviation). */
export function renderRasEmailHtml(content: RasEmailContent): string {
  const base = getEmailAppBaseUrl();
  const logoUrl = `${base}/marketing/logo.png`;
  const cta = absoluteHref(content.ctaHref, base);
  const ctaLabel = escapeHtml(content.ctaLabel ?? "Open dashboard");
  const eyebrow = escapeHtml(content.eyebrow ?? "Remote Air Service");
  const title = escapeHtml(content.title);
  const year = new Date().getFullYear();

  const ctaBlock = cta
    ? `<tr>
        <td style="padding:8px 0 4px;">
          <a href="${escapeHtml(cta)}"
             style="display:inline-block;padding:12px 22px;background:${GOLD};color:#12110f;text-decoration:none;font-weight:700;font-size:14px;border-radius:6px;letter-spacing:0.02em;">
            ${ctaLabel}
          </a>
        </td>
      </tr>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(content.subject)}</title>
</head>
<body style="margin:0;padding:0;background:${BG};color:${TEXT};font-family:Montserrat,Segoe UI,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BG};padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${SURFACE};border:1px solid ${BORDER};border-radius:12px;overflow:hidden;">
          <tr>
            <td style="padding:22px 28px 12px;border-bottom:1px solid ${BORDER};">
              <img src="${escapeHtml(logoUrl)}" alt="Remote Air Service" width="140" style="display:block;height:auto;max-width:140px;" />
              <p style="margin:14px 0 0;font-size:11px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;color:${GOLD};">${eyebrow}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 28px 8px;">
              <h1 style="margin:0 0 14px;font-size:22px;line-height:1.3;font-weight:700;color:${TEXT};">${title}</h1>
              ${paragraphsHtml(content.body)}
            </td>
          </tr>
          ${ctaBlock ? `<tr><td style="padding:4px 28px 24px;"><table role="presentation">${ctaBlock}</table></td></tr>` : `<tr><td style="padding:0 0 16px;"></td></tr>`}
          <tr>
            <td style="padding:16px 28px 22px;border-top:1px solid ${BORDER};">
              <p style="margin:0;font-size:12px;line-height:1.5;color:${MUTED};">
                You’re receiving this because of activity on your Remote Air Service account.
                Manage notification preferences in your dashboard.
              </p>
              <p style="margin:10px 0 0;font-size:11px;color:#6f6a63;">
                © ${year} Remote Air Service · <a href="${escapeHtml(base)}" style="color:${GOLD};text-decoration:none;">remoteairservice.com</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

/** Plain-text companion for HTML emails. */
export function renderRasEmailText(content: RasEmailContent): string {
  const base = getEmailAppBaseUrl();
  const cta = absoluteHref(content.ctaHref, base);
  const lines = [
    content.title,
    "",
    content.body,
  ];
  if (cta) {
    lines.push("", `${content.ctaLabel ?? "Open"}: ${cta}`);
  }
  lines.push("", "— Remote Air Service");
  return lines.join("\n");
}
