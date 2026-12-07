import { auth } from "@/auth";
import { assertSuperAdminIpAllowed } from "@/lib/auth/admin-ip-allowlist";
import {
  canUseRoleSwitcher,
  resolveDashboardMode,
} from "@/lib/auth/dashboard-mode";
import { readDashboardModeCookie } from "@/lib/auth/dashboard-mode-server";
import { prisma } from "@/lib/db";
import { isAdminRole, type UserRole } from "@/types/roles";
import type { Session } from "next-auth";

export async function requireAdminSession(): Promise<
  | { ok: true; session: Session; userId: string; role: UserRole }
  | { ok: false; status: 401 | 403; error: string }
> {
  const session = await auth();

  if (!session?.user?.id) {
    return { ok: false, status: 401, error: "Authentication required." };
  }

  const role = session.user.role as UserRole;
  if (!isAdminRole(role)) {
    return { ok: false, status: 403, error: "Admin access only." };
  }

  const hasPilotProfile =
    session.user.hasPilotProfile === true ||
    Boolean(
      await prisma.pilotProfile.findUnique({
        where: { userId: session.user.id },
        select: { id: true },
      }),
    );

  if (canUseRoleSwitcher({ role, hasPilotProfile })) {
    const mode = resolveDashboardMode({
      role,
      hasPilotProfile,
      cookieValue: await readDashboardModeCookie(),
    });
    if (mode !== "management") {
      return {
        ok: false,
        status: 403,
        error: "Switch to management mode to use admin tools.",
      };
    }
  }

  if (role === "super_admin") {
    const ipCheck = await assertSuperAdminIpAllowed();
    if (!ipCheck.ok) {
      return { ok: false, status: 403, error: ipCheck.error };
    }
  }

  return { ok: true, session, userId: session.user.id, role };
}
