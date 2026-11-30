import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/db";
import {
  isDeliverableEmailAddress,
  isEmailDeliveryConfigured,
  sendBrandedEmail,
} from "@/lib/notifications/email";
import { buildEmailVerifyTemplate } from "@/lib/notifications/email-templates";

const TOKEN_TTL_MS = 48 * 60 * 60 * 1000;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Public site origin for verification links and post-verify redirects. */
export function appBaseUrl(request?: Request): string {
  const raw =
    process.env.NEXTAUTH_URL?.trim() ||
    process.env.AUTH_URL?.trim() ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() ||
    process.env.VERCEL_URL?.trim() ||
    (request ? new URL(request.url).origin : "") ||
    "http://localhost:3000";
  if (raw.startsWith("http")) return raw.replace(/\/$/, "");
  return `https://${raw.replace(/\/$/, "")}`;
}

export async function createAndSendEmailVerification(
  userId: string,
  email: string,
): Promise<{ sent: boolean; autoVerified: boolean; verifyUrl?: string }> {
  // Seed/QA inboxes cannot receive mail — mark verified so local testing works.
  if (!isDeliverableEmailAddress(email)) {
    await prisma.user.update({
      where: { id: userId },
      data: { emailVerifiedAt: new Date() },
    });
    return { sent: false, autoVerified: true };
  }

  const token = randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + TOKEN_TTL_MS);

  await prisma.emailVerificationToken.deleteMany({ where: { userId } });
  await prisma.emailVerificationToken.create({
    data: { userId, tokenHash, expiresAt },
  });

  // Hit the API GET directly so confirmation is server-side and idempotent
  // (avoids client double-POST showing "invalid" after a successful verify).
  const verifyUrl = `${appBaseUrl()}/api/auth/verify-email?token=${encodeURIComponent(token)}`;
  const sent = await sendBrandedEmail(email, buildEmailVerifyTemplate(verifyUrl));

  return { sent, autoVerified: false, verifyUrl };
}

export type VerifyEmailResult =
  | { ok: true; email: string; newlyVerified: boolean }
  | { ok: false; error: string };

/**
 * Confirm email from a one-time link. Idempotent: re-opening the same link
 * after success returns ok without erroring (welcome must only fire once).
 */
export async function verifyEmailToken(token: string): Promise<VerifyEmailResult> {
  const raw = token.trim();
  if (!raw) {
    return { ok: false, error: "Missing verification token." };
  }

  const tokenHash = hashToken(raw);
  const row = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash },
    include: {
      user: { select: { id: true, email: true, emailVerifiedAt: true } },
    },
  });

  if (!row) {
    return { ok: false, error: "Invalid or expired verification link." };
  }

  if (row.expiresAt.getTime() < Date.now()) {
    await prisma.emailVerificationToken.delete({ where: { id: row.id } });
    return {
      ok: false,
      error:
        "This verification link has expired. Request a new confirmation email from the login page.",
    };
  }

  // Already confirmed (email client prefetch, double-click, Strict Mode remount).
  if (row.user.emailVerifiedAt) {
    return { ok: true, email: row.user.email, newlyVerified: false };
  }

  await prisma.user.update({
    where: { id: row.userId },
    data: { emailVerifiedAt: new Date() },
  });

  // Keep the token until expiry so repeat clicks stay idempotent.
  // Resend replaces tokens via deleteMany.

  return { ok: true, email: row.user.email, newlyVerified: true };
}

export async function resendEmailVerification(
  email: string,
): Promise<
  | { ok: true; emailSent: boolean; message: string }
  | { ok: false; error: string }
> {
  const user = await prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
    select: { id: true, email: true, emailVerifiedAt: true },
  });
  if (!user) {
    // Do not leak existence
    return {
      ok: true,
      emailSent: true,
      message:
        "If an unverified account exists for that email, a new link was sent.",
    };
  }
  if (user.emailVerifiedAt) {
    return { ok: false, error: "This email is already verified. You can log in." };
  }

  if (
    isDeliverableEmailAddress(user.email) &&
    process.env.NODE_ENV === "production" &&
    !isEmailDeliveryConfigured()
  ) {
    return {
      ok: false,
      error:
        "Email delivery is temporarily unavailable. Please try again shortly or contact support.",
    };
  }

  const verification = await createAndSendEmailVerification(user.id, user.email);
  if (!verification.sent && !verification.autoVerified) {
    return {
      ok: false,
      error:
        "We could not send the confirmation email. Check your address and try again in a minute.",
    };
  }

  return {
    ok: true,
    emailSent: verification.sent || verification.autoVerified,
    message: "Verification email sent. Check your inbox and spam folder.",
  };
}
