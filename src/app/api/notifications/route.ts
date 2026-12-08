import { NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  canUseRoleSwitcher,
  DASHBOARD_MODE_COOKIE,
  resolveDashboardMode,
  type DashboardMode,
} from "@/lib/auth/dashboard-mode";
import {
  getUnreadCount,
  listNotificationsForUser,
  markAllNotificationsRead,
} from "@/lib/notifications/notify";
import { resolveUserNotificationTimezone } from "@/lib/notifications/user-timezone";
import { prisma } from "@/lib/db";
import { cookies } from "next/headers";
import type { UserRole } from "@/types/roles";

export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      );
    }

    const role = session.user.role as UserRole;
    const { searchParams } = new URL(request.url);
    const unreadOnly = searchParams.get("unreadOnly") === "1";

    const profile = await prisma.pilotProfile.findUnique({
      where: { userId: session.user.id },
      select: { id: true },
    });
    const hasPilotProfile =
      Boolean(session.user.hasPilotProfile) || Boolean(profile);

    const jar = await cookies();
    const modeCookie = jar.get(DASHBOARD_MODE_COOKIE)?.value;
    const dashboardMode: DashboardMode = resolveDashboardMode({
      role,
      hasPilotProfile,
      cookieValue: modeCookie,
    });
    const canSwitch = canUseRoleSwitcher({ role, hasPilotProfile });

    const [notifications, unreadCount, timezone] = await Promise.all([
      listNotificationsForUser(session.user.id, {
        unreadOnly,
        limit: 30,
        role,
        hasPilotProfile,
        dashboardMode,
      }),
      getUnreadCount(session.user.id),
      resolveUserNotificationTimezone(session.user.id),
    ]);

    return NextResponse.json({
      notifications,
      unreadCount,
      timezone,
      hasPilotProfile,
      dashboardMode,
      canSwitch,
    });
  } catch (error) {
    console.error("[GET /api/notifications]", error);
    return NextResponse.json(
      { error: "Failed to load notifications." },
      { status: 500 },
    );
  }
}

export async function POST() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Authentication required." },
        { status: 401 },
      );
    }

    await markAllNotificationsRead(session.user.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[POST /api/notifications]", error);
    return NextResponse.json(
      { error: "Failed to update notifications." },
      { status: 500 },
    );
  }
}
