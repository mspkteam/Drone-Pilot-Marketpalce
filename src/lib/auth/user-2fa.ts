import "server-only";

import { prisma } from "@/lib/db";
import { getPersistedPlatformConfig } from "@/lib/admin/platform-settings";
import { verifyPassword } from "@/lib/auth/password";
import { isAdminRole, type UserRole } from "@/types/roles";
import {
  buildTotpUri,
  consumeBackupCode,
  createTotpSecret,
  decryptSecretFromStorage,
  encryptSecretForStorage,
  generateBackupCodes,
  hashBackupCodes,
  totpQrDataUrl,
  verifyTotpToken,
} from "@/lib/auth/totp";

function countBackupCodes(json: string | null | undefined): number {
  if (!json) return 0;
  try {
    const arr = JSON.parse(json) as unknown[];
    return Array.isArray(arr) ? arr.length : 0;
  } catch {
    return 0;
  }
}

export async function isAdmin2faEnforced(): Promise<boolean> {
  const config = await getPersistedPlatformConfig();
  const setting = config.security.find((row) => row.id === "require-admin-2fa");
  return setting?.enabled === true;
}

export async function getUser2faStatus(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      email: true,
      role: true,
      totpEnabledAt: true,
      totpSecretEnc: true,
      totpBackupCodesJson: true,
    },
  });
  if (!user) return null;

  const role = user.role as UserRole;
  const enforced =
    isAdminRole(role) && (await isAdmin2faEnforced());
  const enabled = Boolean(user.totpEnabledAt);
  return {
    email: user.email,
    role,
    enabled,
    enforced,
    mustEnroll: enforced && !enabled,
    pendingSetup: Boolean(user.totpSecretEnc) && !enabled,
    backupCodesRemaining: countBackupCodes(user.totpBackupCodesJson),
    /** Payment / sensitive action step-up mode */
    stepUpMode: enabled ? ("totp" as const) : ("password" as const),
  };
}

export async function startUser2faEnroll(userId: string): Promise<
  | { ok: true; secret: string; uri: string; qrDataUrl: string }
  | { ok: false; error: string; status: 400 | 404 }
> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, totpEnabledAt: true },
  });
  if (!user) return { ok: false, error: "User not found.", status: 404 };
  if (user.totpEnabledAt) {
    return {
      ok: false,
      error: "2FA is already enabled. Disable it before re-enrolling.",
      status: 400,
    };
  }

  const secret = createTotpSecret();
  const uri = buildTotpUri(secret, user.email);
  const qrDataUrl = await totpQrDataUrl(uri);
  await prisma.user.update({
    where: { id: userId },
    data: {
      totpSecretEnc: encryptSecretForStorage(secret),
      totpEnabledAt: null,
      totpBackupCodesJson: null,
    },
  });
  return { ok: true, secret, uri, qrDataUrl };
}

export async function confirmUser2faEnroll(
  userId: string,
  token: string,
): Promise<
  | { ok: true; backupCodes: string[] }
  | { ok: false; error: string; status: 400 | 404 }
> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { totpSecretEnc: true, totpEnabledAt: true },
  });
  if (!user?.totpSecretEnc) {
    return { ok: false, error: "Start enrollment first.", status: 400 };
  }
  if (user.totpEnabledAt) {
    return { ok: false, error: "2FA is already enabled.", status: 400 };
  }

  const secret = decryptSecretFromStorage(user.totpSecretEnc);
  if (!(await verifyTotpToken(secret, token))) {
    return { ok: false, error: "Invalid authenticator code.", status: 400 };
  }

  const backupCodes = generateBackupCodes();
  await prisma.user.update({
    where: { id: userId },
    data: {
      totpEnabledAt: new Date(),
      totpBackupCodesJson: await hashBackupCodes(backupCodes),
    },
  });
  return { ok: true, backupCodes };
}

export async function verifyUserTotpOrBackup(
  userId: string,
  tokenOrBackup: string,
): Promise<{ ok: true } | { ok: false; error: string; status: 400 | 404 }> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      totpSecretEnc: true,
      totpEnabledAt: true,
      totpBackupCodesJson: true,
    },
  });
  if (!user) return { ok: false, error: "User not found.", status: 404 };
  if (!user.totpEnabledAt || !user.totpSecretEnc) {
    return { ok: false, error: "2FA is not enabled.", status: 400 };
  }

  const secret = decryptSecretFromStorage(user.totpSecretEnc);
  if (await verifyTotpToken(secret, tokenOrBackup)) {
    return { ok: true };
  }

  const backup = await consumeBackupCode(
    user.totpBackupCodesJson,
    tokenOrBackup,
  );
  if (backup.ok) {
    await prisma.user.update({
      where: { id: userId },
      data: { totpBackupCodesJson: backup.nextJson },
    });
    return { ok: true };
  }

  return {
    ok: false,
    error: "Invalid authenticator or backup code.",
    status: 400,
  };
}

export async function disableUser2fa(
  userId: string,
  tokenOrBackup: string,
): Promise<{ ok: true } | { ok: false; error: string; status: 400 | 404 }> {
  const verified = await verifyUserTotpOrBackup(userId, tokenOrBackup);
  if (!verified.ok) return verified;

  await prisma.user.update({
    where: { id: userId },
    data: {
      totpSecretEnc: null,
      totpEnabledAt: null,
      totpBackupCodesJson: null,
    },
  });
  return { ok: true };
}

/** Login challenge: any role with TOTP enabled. */
export function userNeedsTotpChallenge(user: {
  totpEnabledAt: Date | null;
}): boolean {
  return Boolean(user.totpEnabledAt);
}

/**
 * Sensitive payment actions: TOTP if enrolled, otherwise password re-entry.
 */
export async function requirePaymentStepUp(
  userId: string,
  input: { password?: string; totp?: string },
): Promise<
  | { ok: true }
  | {
      ok: false;
      error: string;
      status: 400 | 401 | 403 | 404;
      code: "step_up_required" | "step_up_failed";
      mode: "totp" | "password";
    }
> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      passwordHash: true,
      totpEnabledAt: true,
      totpSecretEnc: true,
      totpBackupCodesJson: true,
    },
  });
  if (!user) {
    return {
      ok: false,
      error: "User not found.",
      status: 404,
      code: "step_up_failed",
      mode: "password",
    };
  }

  if (user.totpEnabledAt) {
    const totp = input.totp?.trim() ?? "";
    if (!totp) {
      return {
        ok: false,
        error: "Enter your authenticator code to continue payment.",
        status: 401,
        code: "step_up_required",
        mode: "totp",
      };
    }
    const check = await verifyUserTotpOrBackup(userId, totp);
    if (!check.ok) {
      return {
        ok: false,
        error: check.error,
        status: 403,
        code: "step_up_failed",
        mode: "totp",
      };
    }
    return { ok: true };
  }

  const password = input.password ?? "";
  if (!password) {
    return {
      ok: false,
      error: "Confirm your password to continue payment.",
      status: 401,
      code: "step_up_required",
      mode: "password",
    };
  }
  if (!(await verifyPassword(password, user.passwordHash))) {
    return {
      ok: false,
      error: "Incorrect password.",
      status: 403,
      code: "step_up_failed",
      mode: "password",
    };
  }
  return { ok: true };
}
