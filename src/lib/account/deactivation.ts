import { prisma } from "@/lib/db";

/** Default grace window before permanent purge (overridable via platform settings). */
export const DEFAULT_ACCOUNT_REACTIVATION_DAYS = 30;

export const ACCOUNT_REACTIVATION_DAYS_MIN = 1;
export const ACCOUNT_REACTIVATION_DAYS_MAX = 365;

/** @deprecated Prefer getAccountReactivationDays() — kept for tests/sync callers. */
export const ACCOUNT_REACTIVATION_DAYS = DEFAULT_ACCOUNT_REACTIVATION_DAYS;

export function clampAccountReactivationDays(days: number): number {
  if (!Number.isFinite(days)) return DEFAULT_ACCOUNT_REACTIVATION_DAYS;
  const rounded = Math.round(days);
  return Math.min(
    ACCOUNT_REACTIVATION_DAYS_MAX,
    Math.max(ACCOUNT_REACTIVATION_DAYS_MIN, rounded),
  );
}

export async function getAccountReactivationDays(): Promise<number> {
  try {
    const { getPersistedPlatformConfig } = await import(
      "@/lib/admin/platform-settings"
    );
    const config = await getPersistedPlatformConfig();
    return clampAccountReactivationDays(
      config.accountReactivationDays ?? DEFAULT_ACCOUNT_REACTIVATION_DAYS,
    );
  } catch {
    return DEFAULT_ACCOUNT_REACTIVATION_DAYS;
  }
}

export function reactivationDeadline(
  deactivatedAt: Date,
  graceDays: number = DEFAULT_ACCOUNT_REACTIVATION_DAYS,
): Date {
  const deadline = new Date(deactivatedAt);
  deadline.setUTCDate(
    deadline.getUTCDate() + clampAccountReactivationDays(graceDays),
  );
  return deadline;
}

export function canReactivateAt(
  deactivatedAt: Date | null,
  now = new Date(),
  graceDays: number = DEFAULT_ACCOUNT_REACTIVATION_DAYS,
): boolean {
  if (!deactivatedAt) return false;
  return (
    now.getTime() <= reactivationDeadline(deactivatedAt, graceDays).getTime()
  );
}

export function purgeCutoffDate(
  now = new Date(),
  graceDays: number = DEFAULT_ACCOUNT_REACTIVATION_DAYS,
): Date {
  const cutoff = new Date(now);
  cutoff.setUTCDate(
    cutoff.getUTCDate() - clampAccountReactivationDays(graceDays),
  );
  return cutoff;
}

/**
 * How much of the grace window has elapsed (0–100).
 * 0% = just deactivated; 100% = window ended / overdue.
 */
export function gracePeriodElapsedPercent(
  deactivatedAt: Date | null | undefined,
  now = new Date(),
  graceDays: number = DEFAULT_ACCOUNT_REACTIVATION_DAYS,
): number | null {
  if (!deactivatedAt) return null;
  const days = clampAccountReactivationDays(graceDays);
  const totalMs = days * 24 * 60 * 60 * 1000;
  if (totalMs <= 0) return 100;
  const elapsed = now.getTime() - deactivatedAt.getTime();
  if (elapsed <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((elapsed / totalMs) * 100)));
}

export function gracePeriodRemainingPercent(
  deactivatedAt: Date | null | undefined,
  now = new Date(),
  graceDays: number = DEFAULT_ACCOUNT_REACTIVATION_DAYS,
): number | null {
  const elapsed = gracePeriodElapsedPercent(deactivatedAt, now, graceDays);
  if (elapsed == null) return null;
  return 100 - elapsed;
}

export async function deactivateUserAccount(userId: string) {
  return prisma.user.update({
    where: { id: userId },
    data: {
      status: "deactivated",
      deactivatedAt: new Date(),
    },
  });
}

/**
 * Permanently deletes accounts whose reactivation window has ended.
 * Cascades remove profile/marketplace rows; batches to avoid long transactions.
 */
export async function purgeExpiredDeactivatedAccounts(
  now = new Date(),
  limit = 25,
): Promise<{
  attempted: number;
  purged: number;
  failedIds: string[];
  graceDays: number;
}> {
  const graceDays = await getAccountReactivationDays();
  const cutoff = purgeCutoffDate(now, graceDays);
  const expired = await prisma.user.findMany({
    where: {
      status: "deactivated",
      deactivatedAt: { lt: cutoff, not: null },
    },
    select: { id: true },
    take: Math.max(1, Math.min(limit, 100)),
    orderBy: { deactivatedAt: "asc" },
  });

  let purged = 0;
  const failedIds: string[] = [];
  for (const row of expired) {
    try {
      // Prefer the shared hard-delete path so FK graphs are cleaned the same way.
      const { deleteMemberUser } = await import(
        "@/lib/admin/delete-member-user"
      );
      const result = await deleteMemberUser(row.id, row.id, {
        allowSelf: true,
        forceHard: true,
      });
      if (result.ok) {
        purged += 1;
      } else {
        // Fallback: cascade delete if role blocks allowSelf (staff).
        await prisma.user.delete({ where: { id: row.id } });
        purged += 1;
      }
    } catch (err) {
      failedIds.push(row.id);
      if (process.env.NODE_ENV === "development") {
        console.warn("[purgeExpiredDeactivatedAccounts] failed", row.id, err);
      }
    }
  }

  return { attempted: expired.length, purged, failedIds, graceDays };
}

export async function reactivateUserIfEligible(userId: string): Promise<{
  ok: true;
  restored: boolean;
} | { ok: false; error: string }> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, status: true, deactivatedAt: true },
  });
  if (!user) {
    return { ok: false, error: "Account not found." };
  }
  if (user.status === "active") {
    return { ok: true, restored: false };
  }
  if (user.status !== "deactivated") {
    return { ok: false, error: "This account cannot be reactivated from login." };
  }

  const graceDays = await getAccountReactivationDays();
  if (!canReactivateAt(user.deactivatedAt, new Date(), graceDays)) {
    try {
      const { deleteMemberUser } = await import(
        "@/lib/admin/delete-member-user"
      );
      await deleteMemberUser(user.id, user.id, {
        allowSelf: true,
        forceHard: true,
      });
    } catch {
      try {
        await prisma.user.delete({ where: { id: user.id } });
      } catch {
        /* keep row if FK restrict; login still blocked */
      }
    }
    return {
      ok: false,
      error: `The ${graceDays}-day reactivation window has ended. Contact support.`,
    };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { status: "active", deactivatedAt: null },
  });
  return { ok: true, restored: true };
}
