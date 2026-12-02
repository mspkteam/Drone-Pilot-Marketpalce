import "server-only";

import { prisma } from "@/lib/db";
import { getPersistedPlatformConfig } from "@/lib/admin/platform-settings";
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

export async function isAdmin2faEnforced(): Promise<boolean> {
  const config = await getPersistedPlatformConfig();
  const setting = config.security.find((row) => row.id === "require-admin-2fa");
  return setting?.enabled === true;
}

export async function getAdmin2faStatus(userId: string) {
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
  if (!user || !isAdminRole(user.role as UserRole)) {
    return null;
  }
  const enforced = await isAdmin2faEnforced();
  const enabled = Boolean(user.totpEnabledAt);
  return {
    email: user.email,
    enabled,
    enforced,
    mustEnroll: enforced && !enabled,
    pendingSetup: Boolean(user.totpSecretEnc) && !enabled,
    backupCodesRemaining: countBackupCodes(user.totpBackupCodesJson),
  };
}

function countBackupCodes(json: string | null | undefined): number {
  if (!json) return 0;
  try {
    const arr = JSON.parse(json) as unknown[];
    return Array.isArray(arr) ? arr.length : 0;
  } catch {
    return 0;
  }
}

export async function startAdmin2faEnroll(userId: string): Promise<
  | { ok: true; secret: string; uri: string; qrDataUrl: string }
  | { ok: false; error: string; status: 400 | 403 | 404 }
> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, role: true, totpEnabledAt: true },
  });
  if (!user) return { ok: false, error: "User not found.", status: 404 };
  if (!isAdminRole(user.role as UserRole)) {
    return { ok: false, error: "Admin accounts only.", status: 403 };
  }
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

export async function confirmAdmin2faEnroll(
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
  const valid = await verifyTotpToken(secret, token);
  if (!valid) {
    return { ok: false, error: "Invalid authenticator code.", status: 400 };
  }

  const backupCodes = generateBackupCodes();
  const totpBackupCodesJson = await hashBackupCodes(backupCodes);
  await prisma.user.update({
    where: { id: userId },
    data: {
      totpEnabledAt: new Date(),
      totpBackupCodesJson,
    },
  });
  return { ok: true, backupCodes };
}

export async function disableAdmin2fa(
  userId: string,
  tokenOrBackup: string,
): Promise<{ ok: true } | { ok: false; error: string; status: 400 | 404 }> {
  const verified = await verifyAdminTotpOrBackup(userId, tokenOrBackup);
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

export async function verifyAdminTotpOrBackup(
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

  return { ok: false, error: "Invalid authenticator or backup code.", status: 400 };
}

/** Used by credentials authorize after password check. */
export async function adminNeedsTotpChallenge(user: {
  id: string;
  role: string;
  totpEnabledAt: Date | null;
}): Promise<boolean> {
  if (!isAdminRole(user.role as UserRole)) return false;
  return Boolean(user.totpEnabledAt);
}
