import { prisma } from "@/lib/db";
import {
  renderRasEmailHtml,
  renderRasEmailText,
  type RasEmailContent,
} from "@/lib/notifications/email-templates";
import {
  getSmtpConfig,
  isDeliverableEmailAddress,
  isEmailDeliveryConfigured,
} from "@/lib/notifications/smtp-config";

export type EmailPayload = {
  to: string;
  subject: string;
  text: string;
  html?: string;
};

export { isDeliverableEmailAddress };

export async function sendTransactionalEmail(payload: EmailPayload): Promise<boolean> {
  if (!isDeliverableEmailAddress(payload.to)) {
    console.info(
      `[email] skip non-deliverable address (seed/QA): ${payload.to} — ${payload.subject}`,
    );
    return false;
  }

  const smtp = getSmtpConfig();

  if (!smtp) {
    if (process.env.NODE_ENV === "production") {
      console.warn(
        "[email] SMTP not configured — skipping send:",
        payload.subject,
        "→",
        payload.to,
      );
      return false;
    }

    console.info(
      `[email] (dev log) ${process.env.EMAIL_FROM ?? "noreply@remoteairservice.com"} → ${payload.to}\n  Subject: ${payload.subject}\n  ${payload.text}`,
    );
    return true;
  }

  try {
    const nodemailer = await import("nodemailer");
    const transport = nodemailer.default.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      auth: {
        user: smtp.user,
        pass: smtp.password,
      },
      connectionTimeout: 15_000,
      greetingTimeout: 15_000,
      socketTimeout: 20_000,
    });

    await transport.sendMail({
      from: smtp.from,
      to: payload.to,
      subject: payload.subject,
      text: payload.text,
      html: payload.html,
    });

    console.info(`[email] sent ${payload.subject} → ${payload.to}`);
    return true;
  } catch (error) {
    console.error("[email] SMTP send failed:", error);
    return false;
  }
}

export type EmailUserOptions = {
  /** Override HTML; defaults to branded RAS template. */
  html?: string;
  ctaHref?: string | null;
  ctaLabel?: string;
  eyebrow?: string;
};

/**
 * Send a branded transactional email to a user.
 * Always includes HTML + plain-text unless `html` is explicitly provided
 * without needing the template (still wraps text).
 */
export async function emailUser(
  userId: string,
  subject: string,
  text: string,
  options?: EmailUserOptions,
): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });
  if (!user?.email) return false;

  const content: RasEmailContent = {
    subject,
    title: subject,
    body: text,
    ctaHref: options?.ctaHref,
    ctaLabel: options?.ctaLabel,
    eyebrow: options?.eyebrow,
  };

  const html = options?.html ?? renderRasEmailHtml(content);
  const plain = renderRasEmailText(content);

  return sendTransactionalEmail({
    to: user.email,
    subject,
    text: plain,
    html,
  });
}

export { isEmailDeliveryConfigured };
