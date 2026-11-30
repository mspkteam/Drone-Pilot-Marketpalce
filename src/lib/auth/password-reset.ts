import { createHash, randomBytes } from "crypto";
import { appBaseUrl } from "@/lib/auth/email-verification";
import { hashPassword } from "@/lib/auth/password";
import { validatePasswordStrength } from "@/lib/auth/validation";
import { prisma } from "@/lib/db";
import {
  isDeliverableEmailAddress,
  isEmailDeliveryConfigured,
  sendBrandedEmail,
} from "@/lib/notifications/email";
import { buildPasswordResetTemplate } from "@/lib/notifications/email-templates";

const TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

const GENERIC_REQUEST_MESSAGE =
  "If an account exists for that email, a password reset link was sent. Check your inbox and spam folder.";

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export type RequestPasswordResetResult =
  | { ok: true; message: string; resetUrl?: string }
  | { ok: false; error: string };

/**
 * Creates a one-time reset token and emails the link.
 * Always returns a generic success message when the email is unknown (no account leak).
 */
export async function requestPasswordReset(
  emailRaw: string,
): Promise<RequestPasswordResetResult> {
  const email = emailRaw.trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Enter a valid email address." };
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, status: true },
  });

  if (!user) {
    return { ok: true, message: GENERIC_REQUEST_MESSAGE };
  }

  if (user.status === "suspended") {
    // Same generic copy — do not confirm suspension via this endpoint.
    return { ok: true, message: GENERIC_REQUEST_MESSAGE };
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

  const token = randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + TOKEN_TTL_MS);

  await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });
  await prisma.passwordResetToken.create({
    data: { userId: user.id, tokenHash, expiresAt },
  });

  const resetUrl = `${appBaseUrl()}/reset-password?token=${encodeURIComponent(token)}`;

  if (!isDeliverableEmailAddress(user.email)) {
    console.info(
      `[password-reset] seed/QA inbox — reset link for ${user.email}: ${resetUrl}`,
    );
    return {
      ok: true,
      message: GENERIC_REQUEST_MESSAGE,
      ...(process.env.NODE_ENV !== "production" ? { resetUrl } : {}),
    };
  }

  const sent = await sendBrandedEmail(
    user.email,
    buildPasswordResetTemplate(resetUrl),
  );

  if (!sent) {
    return {
      ok: false,
      error:
        "We could not send the reset email. Check your address and try again in a minute.",
    };
  }

  return {
    ok: true,
    message: GENERIC_REQUEST_MESSAGE,
    ...(process.env.NODE_ENV !== "production" ? { resetUrl } : {}),
  };
}

export type ConfirmPasswordResetResult =
  | { ok: true; email: string }
  | { ok: false; error: string };

export async function confirmPasswordReset(input: {
  token: string;
  password: string;
}): Promise<ConfirmPasswordResetResult> {
  const raw = input.token?.trim() ?? "";
  if (!raw) {
    return { ok: false, error: "Missing reset token. Request a new link from the login page." };
  }

  const passwordCheck = validatePasswordStrength(input.password ?? "");
  if (!passwordCheck.ok) {
    return { ok: false, error: passwordCheck.error };
  }

  const tokenHash = hashToken(raw);
  const row = await prisma.passwordResetToken.findUnique({
    where: { tokenHash },
    include: {
      user: { select: { id: true, email: true, status: true } },
    },
  });

  if (!row) {
    return {
      ok: false,
      error: "Invalid or expired reset link. Request a new one from the login page.",
    };
  }

  if (row.expiresAt.getTime() < Date.now()) {
    await prisma.passwordResetToken.delete({ where: { id: row.id } });
    return {
      ok: false,
      error: "This reset link has expired. Request a new one from the login page.",
    };
  }

  if (row.user.status === "suspended") {
    await prisma.passwordResetToken.deleteMany({ where: { userId: row.userId } });
    return {
      ok: false,
      error: "This account cannot reset a password right now. Contact support.",
    };
  }

  const passwordHash = await hashPassword(input.password);
  await prisma.$transaction([
    prisma.user.update({
      where: { id: row.userId },
      data: { passwordHash },
    }),
    prisma.passwordResetToken.deleteMany({ where: { userId: row.userId } }),
  ]);

  return { ok: true, email: row.user.email };
}
