import type { NotificationType } from "@/types/notification";

/** Product name shown in transactional email copy (subjects, footer, alts). */
export const EMAIL_BRAND_NAME = "Drone Pilot Platform";

const GOLD = "#d8b339";
const BG = "#0c0b09";
const SURFACE = "#16140f";
const BORDER = "#2a2620";
const TEXT = "#f4f1ea";
const MUTED = "#a8a29a";
const SUCCESS = "#4ade80";
const DANGER = "#f87171";
const INFO = "#93c5fd";

export type RasEmailContent = {
  subject: string;
  title: string;
  body: string;
  /** Absolute or site-relative CTA path. */
  ctaHref?: string | null;
  ctaLabel?: string;
  eyebrow?: string;
  /** Optional status chip under the title. */
  badge?: string | null;
  badgeTone?: "gold" | "success" | "danger" | "info";
};

/** Standalone transactional emails (not from Notification rows). */
export type StandaloneEmailTemplateId =
  | "email_verify"
  | "password_reset"
  | "waitlist_confirm"
  | "contact_inbox"
  | "invoice_receipt";

export type EmailTemplateId = NotificationType | StandaloneEmailTemplateId;

type TemplateMeta = {
  eyebrow: string;
  ctaLabel: string;
  badgeTone?: RasEmailContent["badgeTone"];
};

const NOTIFICATION_TEMPLATES: Record<NotificationType, TemplateMeta> = {
  welcome: {
    eyebrow: "Account",
    ctaLabel: "Complete your profile",
    badgeTone: "gold",
  },
  job_submitted: {
    eyebrow: "Job Approval",
    ctaLabel: "Review job",
    badgeTone: "info",
  },
  job_approved: {
    eyebrow: "Jobs",
    ctaLabel: "Open job",
    badgeTone: "success",
  },
  job_rejected: {
    eyebrow: "Jobs",
    ctaLabel: "Review job",
    badgeTone: "danger",
  },
  job_unlocked: {
    eyebrow: "Marketplace",
    ctaLabel: "Open mission",
    badgeTone: "gold",
  },
  bid_received: {
    eyebrow: "Offers",
    ctaLabel: "Review offers",
    badgeTone: "gold",
  },
  bid_accepted: {
    eyebrow: "Bookings",
    ctaLabel: "Open booking",
    badgeTone: "success",
  },
  bid_rejected: {
    eyebrow: "Offers",
    ctaLabel: "Browse missions",
    badgeTone: "info",
  },
  booking_status: {
    eyebrow: "Bookings",
    ctaLabel: "View booking",
    badgeTone: "info",
  },
  booking_completed: {
    eyebrow: "Bookings",
    ctaLabel: "View booking",
    badgeTone: "success",
  },
  review_received: {
    eyebrow: "Reviews",
    ctaLabel: "View review",
    badgeTone: "gold",
  },
  message_received: {
    eyebrow: "Messages",
    ctaLabel: "Open conversation",
    badgeTone: "info",
  },
  dispute_update: {
    eyebrow: "Disputes",
    ctaLabel: "View dispute",
    badgeTone: "danger",
  },
  squadron_vote: {
    eyebrow: "Squadron Voting",
    ctaLabel: "Open ballot",
    badgeTone: "gold",
  },
  verification_approved: {
    eyebrow: "Verification",
    ctaLabel: "View documents",
    badgeTone: "success",
  },
  verification_rejected: {
    eyebrow: "Verification",
    ctaLabel: "Fix documents",
    badgeTone: "danger",
  },
  wing_request: {
    eyebrow: "Wings",
    ctaLabel: "Review request",
    badgeTone: "info",
  },
  wing_earned: {
    eyebrow: "Wings",
    ctaLabel: "View achievements",
    badgeTone: "success",
  },
  support_chat: {
    eyebrow: "Support",
    ctaLabel: "Open support chat",
    badgeTone: "info",
  },
  instructor_invite: {
    eyebrow: "Instructor",
    ctaLabel: "Review invitation",
    badgeTone: "gold",
  },
  payment_update: {
    eyebrow: "Payments",
    ctaLabel: "Open payments",
    badgeTone: "gold",
  },
};

/** All notification email templates (for docs / future admin preview). */
export const EMAIL_TEMPLATE_CATALOG: ReadonlyArray<{
  id: EmailTemplateId;
  eyebrow: string;
  ctaLabel: string;
  description: string;
}> = [
  ...Object.entries(NOTIFICATION_TEMPLATES).map(([id, meta]) => ({
    id: id as NotificationType,
    eyebrow: meta.eyebrow,
    ctaLabel: meta.ctaLabel,
    description: `In-app + email for ${id.replace(/_/g, " ")} events.`,
  })),
  {
    id: "email_verify",
    eyebrow: "Account",
    ctaLabel: "Confirm email",
    description: "Confirm email address after registration.",
  },
  {
    id: "password_reset",
    eyebrow: "Security",
    ctaLabel: "Choose a new password",
    description: "Password reset link (1 hour).",
  },
  {
    id: "waitlist_confirm",
    eyebrow: "Waitlist",
    ctaLabel: `Visit ${EMAIL_BRAND_NAME}`,
    description: "Waitlist signup confirmation.",
  },
  {
    id: "contact_inbox",
    eyebrow: "Contact",
    ctaLabel: "Open inbox",
    description: "Public contact form → support inbox.",
  },
  {
    id: "invoice_receipt",
    eyebrow: "Invoice",
    ctaLabel: "View order",
    description: "Paid job or Uniform Shop invoice with dashboard deep link.",
  },
];

export function getEmailAppBaseUrl(): string {
  const env =
    process.env.AUTH_URL?.trim() ||
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
  if (env) return env.replace(/\/$/, "");
  return "https://www.remoteairservice.com";
}

/** Public marketing site for brand footer (not the app deploy host). */
export function getEmailMarketingSiteUrl(): string {
  const env = process.env.NEXT_PUBLIC_MARKETING_URL?.trim();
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

function badgeColor(tone: RasEmailContent["badgeTone"]): string {
  switch (tone) {
    case "success":
      return SUCCESS;
    case "danger":
      return DANGER;
    case "info":
      return INFO;
    default:
      return GOLD;
  }
}

/** Branded HTML transactional email (dark aviation). */
export function renderRasEmailHtml(content: RasEmailContent): string {
  const base = getEmailAppBaseUrl();
  const marketingSite = getEmailMarketingSiteUrl();
  // Serve logo from the app host so Gmail can fetch it; use 256px seal (not the 51px favicon).
  const logoUrl = `${base}/marketing/logo-email.png`;
  const cta = absoluteHref(content.ctaHref, base);
  const ctaLabel = escapeHtml(content.ctaLabel ?? "Open dashboard");
  const eyebrow = escapeHtml(content.eyebrow ?? EMAIL_BRAND_NAME);
  const title = escapeHtml(content.title);
  const year = new Date().getFullYear();
  const badge = content.badge?.trim();
  const badgeHtml = badge
    ? `<p style="margin:0 0 14px;">
        <span style="display:inline-block;padding:4px 10px;border:1px solid ${badgeColor(content.badgeTone)};border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:${badgeColor(content.badgeTone)};">
          ${escapeHtml(badge)}
        </span>
      </p>`
    : "";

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
              <img src="${escapeHtml(logoUrl)}" alt="${escapeHtml(EMAIL_BRAND_NAME)}" width="72" height="72" style="display:block;width:72px;height:72px;border:0;outline:none;" />
              <p style="margin:14px 0 0;font-size:11px;font-weight:600;letter-spacing:0.14em;text-transform:uppercase;color:${GOLD};">${eyebrow}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 28px 8px;">
              <h1 style="margin:0 0 14px;font-size:22px;line-height:1.3;font-weight:700;color:${TEXT};">${title}</h1>
              ${badgeHtml}
              ${paragraphsHtml(content.body)}
            </td>
          </tr>
          ${ctaBlock ? `<tr><td style="padding:4px 28px 24px;"><table role="presentation">${ctaBlock}</table></td></tr>` : `<tr><td style="padding:0 0 16px;"></td></tr>`}
          <tr>
            <td style="padding:16px 28px 22px;border-top:1px solid ${BORDER};">
              <p style="margin:0;font-size:12px;line-height:1.5;color:${MUTED};">
                You’re receiving this because of activity on your ${escapeHtml(EMAIL_BRAND_NAME)} account.
                Manage notification preferences in your dashboard.
              </p>
              <p style="margin:10px 0 0;font-size:11px;color:#6f6a63;">
                © ${year} ${escapeHtml(EMAIL_BRAND_NAME)} · <a href="${escapeHtml(marketingSite)}" style="color:${GOLD};text-decoration:none;">www.remoteairservice.com</a>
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
  const lines = [content.title, ""];
  if (content.badge) lines.push(`[${content.badge}]`, "");
  lines.push(content.body);
  if (cta) {
    lines.push("", `${content.ctaLabel ?? "Open"}: ${cta}`);
  }
  lines.push("", `— ${EMAIL_BRAND_NAME}`);
  return lines.join("\n");
}

function paymentBadge(
  title: string,
  payload?: Record<string, unknown> | null,
): { badge: string; tone: RasEmailContent["badgeTone"] } {
  const lower = title.toLowerCase();
  if (lower.includes("fail")) return { badge: "Payment failed", tone: "danger" };
  if (payload?.membership === true || lower.includes("membership") || lower.includes("grade")) {
    return { badge: "Membership", tone: "success" };
  }
  if (payload?.instructor === true || lower.includes("instructor")) {
    return { badge: "Instructor", tone: "success" };
  }
  if (payload?.payouts === true || lower.includes("payout")) {
    return { badge: "Payouts", tone: "success" };
  }
  if (payload?.invoice === true || lower.includes("invoice")) {
    return { badge: "Invoice", tone: "gold" };
  }
  if (lower.includes("deliver") || payload?.status === "delivered") {
    return { badge: "Delivered", tone: "success" };
  }
  if (lower.includes("shipped") || payload?.status === "shipped") {
    return { badge: "Shipped", tone: "info" };
  }
  if (lower.includes("refund") || payload?.refunded === true) {
    return { badge: "Refund", tone: "danger" };
  }
  if (lower.includes("cancel") || payload?.status === "cancelled") {
    return { badge: "Cancelled", tone: "danger" };
  }
  if (payload?.orderId || lower.includes("uniform") || lower.includes("order")) {
    return { badge: "Shop order", tone: "info" };
  }
  if (payload?.backgroundCheck || lower.includes("background")) {
    return { badge: "Background check", tone: "info" };
  }
  if (lower.includes("escrow") || lower.includes("funded") || lower.includes("release")) {
    return { badge: "Escrow", tone: "gold" };
  }
  return { badge: "Payment", tone: "gold" };
}

/** Branded invoice / receipt email (PDF attached separately). */
export function buildInvoiceReceiptTemplate(input: {
  invoiceLabel: string;
  summary: string;
  ctaHref?: string | null;
  ctaLabel?: string;
}): RasEmailContent {
  return {
    subject: `Invoice ${input.invoiceLabel} — ${EMAIL_BRAND_NAME}`,
    title: `Invoice ${input.invoiceLabel}`,
    body: `${input.summary}\n\nUse the button below to open your order or payments page (sign in if prompted).`,
    ctaHref: input.ctaHref,
    ctaLabel: input.ctaLabel ?? "View order",
    eyebrow: "Invoice",
    badge: "Receipt",
    badgeTone: "gold",
  };
}

/** Build branded content for a notification-driven email. */
export function buildNotificationEmail(input: {
  type: NotificationType;
  title: string;
  body: string;
  ctaHref?: string | null;
  payload?: Record<string, unknown> | null;
}): RasEmailContent {
  const meta = NOTIFICATION_TEMPLATES[input.type] ?? {
    eyebrow: EMAIL_BRAND_NAME,
    ctaLabel: "View in dashboard",
    badgeTone: "gold" as const,
  };

  let badge: string | null = meta.eyebrow;
  let badgeTone = meta.badgeTone;
  let ctaLabel = meta.ctaLabel;

  if (input.type === "payment_update") {
    const pay = paymentBadge(input.title, input.payload);
    badge = pay.badge;
    badgeTone = pay.tone;
    if (input.payload?.membership === true) ctaLabel = "Open membership";
    else if (input.payload?.instructor === true) ctaLabel = "Open instructor";
    else if (input.payload?.payouts === true) ctaLabel = "Open payouts";
    else if (input.payload?.orderId) ctaLabel = "View order";
    else if (input.payload?.backgroundCheck || input.payload?.backgroundCheckId) {
      ctaLabel = "Open background check";
    } else if (input.payload?.bookingId) ctaLabel = "View booking";
    if (
      typeof input.payload?.status === "string" &&
      (input.payload.status === "shipped" ||
        input.payload.status === "delivered" ||
        input.payload.status === "cancelled")
    ) {
      ctaLabel = "View order";
    }
  } else if (input.type === "job_submitted") {
    if (input.payload?.adminReview === true) {
      badge = "Job Approval";
      ctaLabel = "Open Job Approval";
    } else {
      badge = "Jobs";
      ctaLabel = "View your job";
    }
  } else if (input.type === "welcome") {
    badge =
      input.payload?.orgAppointment === true ? "Management" : "Welcome";
    if (input.payload?.orgAppointment === true) {
      ctaLabel = "Open management dashboard";
    }
  } else if (input.type === "booking_status") {
    const lower = input.title.toLowerCase();
    if (lower.includes("fund") || lower.includes("payment") || lower.includes("payout") || lower.includes("escrow")) {
      badge = "Payment";
      badgeTone = lower.includes("fail") ? "danger" : "gold";
      ctaLabel = input.payload?.payouts === true ? "Open payouts" : "View booking";
    }
  }

  return {
    subject: input.title,
    title: input.title,
    body: input.body,
    ctaHref: input.ctaHref,
    ctaLabel: input.ctaHref ? ctaLabel : undefined,
    eyebrow: meta.eyebrow,
    badge,
    badgeTone,
  };
}

/** Auth: confirm email. */
export function buildEmailVerifyTemplate(verifyUrl: string): RasEmailContent {
  return {
    subject: `Confirm your ${EMAIL_BRAND_NAME} email`,
    title: "Confirm your email",
    body: "Welcome aboard. Confirm your email to continue creating your profile.\n\nThis link expires in 48 hours. If you did not create an account, you can ignore this message.",
    ctaHref: verifyUrl,
    ctaLabel: "Confirm email",
    eyebrow: "Account",
    badge: "Email verification",
    badgeTone: "gold",
  };
}

/** Auth: password reset. */
export function buildPasswordResetTemplate(resetUrl: string): RasEmailContent {
  return {
    subject: `Reset your ${EMAIL_BRAND_NAME} password`,
    title: "Reset your password",
    body: "We received a request to reset your password. This link expires in 1 hour.\n\nIf you did not request a reset, ignore this message — your password will stay the same.",
    ctaHref: resetUrl,
    ctaLabel: "Choose a new password",
    eyebrow: "Security",
    badge: "Password reset",
    badgeTone: "danger",
  };
}

/** Marketing waitlist confirmation. */
export function buildWaitlistConfirmTemplate(roleInterest: string): RasEmailContent {
  return {
    subject: `You're on the ${EMAIL_BRAND_NAME} waitlist`,
    title: "You're on the list",
    body: `Thanks for joining. We'll notify you when we expand in your area.\n\nInterest: ${roleInterest}`,
    ctaHref: "/",
    ctaLabel: `Visit ${EMAIL_BRAND_NAME}`,
    eyebrow: "Waitlist",
    badge: "Confirmed",
    badgeTone: "success",
  };
}

/** Contact form → support inbox. */
export function buildContactInboxTemplate(input: {
  fullName: string;
  email: string;
  role: string;
  phone?: string | null;
  subject: string;
  message: string;
}): RasEmailContent {
  const lines = [
    `Name: ${input.fullName}`,
    `Email: ${input.email}`,
    `Role: ${input.role}`,
    input.phone ? `Phone: ${input.phone}` : null,
    "",
    input.message,
  ]
    .filter((line) => line != null)
    .join("\n");

  return {
    subject: `[Contact] ${input.subject}`,
    title: input.subject,
    body: lines,
    eyebrow: "Contact form",
    badge: "Inbound",
    badgeTone: "info",
  };
}
