import "server-only";

/**
 * Admin-facing 2FA helpers — thin wrappers over shared user 2FA.
 * Admin enforcement (mustEnroll) remains admin-only via platform toggle.
 */
import { isAdminRole, type UserRole } from "@/types/roles";
import {
  confirmUser2faEnroll,
  disableUser2fa,
  getUser2faStatus,
  isAdmin2faEnforced,
  startUser2faEnroll,
  userNeedsTotpChallenge,
  verifyUserTotpOrBackup,
} from "@/lib/auth/user-2fa";

export { isAdmin2faEnforced };

export async function getAdmin2faStatus(userId: string) {
  const status = await getUser2faStatus(userId);
  if (!status || !isAdminRole(status.role as UserRole)) return null;
  return status;
}

export async function startAdmin2faEnroll(userId: string) {
  const status = await getUser2faStatus(userId);
  if (!status || !isAdminRole(status.role as UserRole)) {
    return {
      ok: false as const,
      error: "Admin accounts only.",
      status: 403 as const,
    };
  }
  return startUser2faEnroll(userId);
}

export const confirmAdmin2faEnroll = confirmUser2faEnroll;
export const disableAdmin2fa = disableUser2fa;
export const verifyAdminTotpOrBackup = verifyUserTotpOrBackup;

export async function adminNeedsTotpChallenge(user: {
  id: string;
  role: string;
  totpEnabledAt: Date | null;
}): Promise<boolean> {
  return userNeedsTotpChallenge(user);
}
