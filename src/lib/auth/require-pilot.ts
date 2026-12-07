import { auth } from "@/auth";
import {
  canUseRoleSwitcher,
  resolveDashboardMode,
} from "@/lib/auth/dashboard-mode";
import { readDashboardModeCookie } from "@/lib/auth/dashboard-mode-server";
import { prisma } from "@/lib/db";
import { isAdminRole, type UserRole } from "@/types/roles";
import type { Session } from "next-auth";

export async function requirePilotSession(): Promise<
  | { ok: true; session: Session; userId: string }
  | { ok: false; status: 401 | 403; error: string }
> {
  const session = await auth();

  if (!session?.user?.id) {
    return { ok: false, status: 401, error: "Authentication required." };
  }

  const role = session.user.role as UserRole;
  if (role === "pilot") {
    return { ok: true, session, userId: session.user.id };
  }

  if (!isAdminRole(role)) {
    return { ok: false, status: 403, error: "Pilot access only." };
  }

  let hasPilotProfile = session.user.hasPilotProfile === true;
  if (!hasPilotProfile) {
    const profile = await prisma.pilotProfile.findUnique({
      where: { userId: session.user.id },
      select: { id: true },
    });
    hasPilotProfile = Boolean(profile);
  }

  if (
    canUseRoleSwitcher({ role, hasPilotProfile }) &&
    resolveDashboardMode({
      role,
      hasPilotProfile,
      cookieValue: await readDashboardModeCookie(),
    }) === "pilot"
  ) {
    return { ok: true, session, userId: session.user.id };
  }

  return { ok: false, status: 403, error: "Pilot access only." };
}
