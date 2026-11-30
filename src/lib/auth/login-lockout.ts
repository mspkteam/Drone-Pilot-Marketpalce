import "server-only";

import { prisma } from "@/lib/db";
import { getPersistedPlatformConfig } from "@/lib/admin/platform-settings";

const LOCKOUT_KEY = "auth_login_lockouts";
const MAX_FAILURES = 5;
const LOCK_MS = 24 * 60 * 60 * 1000;

type LockoutEntry = {
  failures: number;
  lockedUntil: string | null;
};

type LockoutMap = Record<string, LockoutEntry>;

async function readMap(): Promise<LockoutMap> {
  const row = await prisma.platformSetting.findUnique({
    where: { key: LOCKOUT_KEY },
  });
  if (!row) return {};
  try {
    const parsed = JSON.parse(row.valueJson) as LockoutMap;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

async function writeMap(map: LockoutMap): Promise<void> {
  await prisma.platformSetting.upsert({
    where: { key: LOCKOUT_KEY },
    create: { key: LOCKOUT_KEY, valueJson: JSON.stringify(map) },
    update: { valueJson: JSON.stringify(map) },
  });
}

export async function isAutoSuspendEnabled(): Promise<boolean> {
  const config = await getPersistedPlatformConfig();
  const setting = config.security.find((row) => row.id === "auto-suspend");
  return setting?.enabled !== false;
}

export async function getLoginLockoutMessage(
  email: string,
): Promise<string | null> {
  if (!(await isAutoSuspendEnabled())) return null;
  const key = email.trim().toLowerCase();
  const map = await readMap();
  const entry = map[key];
  if (!entry?.lockedUntil) return null;
  const until = new Date(entry.lockedUntil);
  if (Number.isNaN(until.getTime()) || until.getTime() <= Date.now()) {
    delete map[key];
    await writeMap(map);
    return null;
  }
  return "This account is temporarily locked after too many failed sign-in attempts. Try again later or contact support.";
}

export async function recordFailedLogin(email: string): Promise<void> {
  if (!(await isAutoSuspendEnabled())) return;
  const key = email.trim().toLowerCase();
  const map = await readMap();
  const current = map[key] ?? { failures: 0, lockedUntil: null };
  if (current.lockedUntil && new Date(current.lockedUntil).getTime() > Date.now()) {
    return;
  }
  const failures = current.failures + 1;
  map[key] = {
    failures,
    lockedUntil:
      failures >= MAX_FAILURES
        ? new Date(Date.now() + LOCK_MS).toISOString()
        : null,
  };
  await writeMap(map);
}

export async function clearFailedLogins(email: string): Promise<void> {
  const key = email.trim().toLowerCase();
  const map = await readMap();
  if (!map[key]) return;
  delete map[key];
  await writeMap(map);
}
