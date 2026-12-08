import { prisma } from "@/lib/db";
import {
  buildNotificationEmail,
  renderRasEmailHtml,
  renderRasEmailText,
  type RasEmailContent,
} from "@/lib/notifications/email-templates";
import {
  getSmtpConfig,
  isDeliverableEmailAddress,
  isEmailDeliveryConfigured,
} from "@/lib/notifications/smtp-config";
import type { NotificationType } from "@/types/notification";

export type EmailAttachment = {
  filename: string;
  content: Buffer;
  contentType?: string;
};

export type EmailPayload = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  attachments?: EmailAttachment[];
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
  const attachmentNote =
    payload.attachments && payload.attachments.length > 0
      ? `\n  Attachments: ${payload.attachments.map((a) => a.filename).join(", ")}`
      : "";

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
      `[email] (dev log) ${process.env.EMAIL_FROM ?? "noreply@remoteairservice.com"} → ${payload.to}\n  Subject: ${payload.subject}\n  ${payload.text}${attachmentNote}`,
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
      attachments: payload.attachments?.map((file) => ({
        filename: file.filename,
        content: file.content,
        contentType: file.contentType ?? "application/pdf",
      })),
    });

    console.info(`[email] sent ${payload.subject} → ${payload.to}${attachmentNote}`);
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
  notificationType?: NotificationType;
  payload?: Record<string, unknown> | null;
  attachments?: EmailAttachment[];
};

/**
 * Send a branded transactional email to a user.
 * Uses the per-event template catalog when `notificationType` is set.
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

  const content: RasEmailContent = options?.notificationType
    ? buildNotificationEmail({
        type: options.notificationType,
        title: subject,
        body: text,
        ctaHref: options.ctaHref,
        payload: options.payload,
      })
    : {
        subject,
        title: subject,
        body: text,
        ctaHref: options?.ctaHref,
        ctaLabel: options?.ctaLabel,
        eyebrow: options?.eyebrow,
      };

  if (options?.ctaLabel && !options.notificationType) {
    content.ctaLabel = options.ctaLabel;
  }

  const html = options?.html ?? renderRasEmailHtml(content);
  const plain = renderRasEmailText(content);

  return sendTransactionalEmail({
    to: user.email,
    subject: content.subject,
    text: plain,
    html,
    attachments: options?.attachments,
  });
}

/** Send a fully built branded email by address (auth / waitlist / contact). */
export async function sendBrandedEmail(
  to: string,
  content: RasEmailContent,
  options?: { attachments?: EmailAttachment[] },
): Promise<boolean> {
  return sendTransactionalEmail({
    to,
    subject: content.subject,
    text: renderRasEmailText(content),
    html: renderRasEmailHtml(content),
    attachments: options?.attachments,
  });
}

export { isEmailDeliveryConfigured };
