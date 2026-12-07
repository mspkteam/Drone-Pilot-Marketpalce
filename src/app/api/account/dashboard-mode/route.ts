import { NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  canUseRoleSwitcher,
  DASHBOARD_MODE_COOKIE,
  dashboardHomeForMode,
  dashboardModeCookieOptions,
  hasPilotProfileCookieOptions,
  isDashboardMode,
  resolveDashboardMode,
  type DashboardMode,
} from "@/lib/auth/dashboard-mode";
import { prisma } from "@/lib/db";
import { cookies } from "next/headers";
import type { UserRole } from "@/types/roles";

function applySwitcherCookies(
  response: NextResponse,
  mode: DashboardMode,
  hasPilotProfile: boolean,
) {
  const modeOpts = dashboardModeCookieOptions(mode);
  response.cookies.set(modeOpts.name, modeOpts.value, {
    httpOnly: modeOpts.httpOnly,
    sameSite: modeOpts.sameSite,
    path: modeOpts.path,
    secure: modeOpts.secure,
    maxAge: modeOpts.maxAge,
  });
  const profileOpts = hasPilotProfileCookieOptions(hasPilotProfile);
  response.cookies.set(profileOpts.name, profileOpts.value, {
    httpOnly: profileOpts.httpOnly,
    sameSite: profileOpts.sameSite,
    path: profileOpts.path,
    secure: profileOpts.secure,
    maxAge: profileOpts.maxAge,
  });
}

/** GET current switcher eligibility + mode. */
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const role = session.user.role as UserRole;
  const profile = await prisma.pilotProfile.findUnique({
    where: { userId: session.user.id },
    select: { id: true },
  });
  const hasPilotProfile = Boolean(profile);
  const canSwitch = canUseRoleSwitcher({ role, hasPilotProfile });

  const jar = await cookies();
  const raw = jar.get(DASHBOARD_MODE_COOKIE)?.value;
  const mode = resolveDashboardMode({
    role,
    hasPilotProfile,
    cookieValue: raw,
  });

  const response = NextResponse.json({
    canSwitch,
    mode,
    hasPilotProfile,
    role,
    homeHref: dashboardHomeForMode(mode),
  });
  if (canSwitch) {
    applySwitcherCookies(response, mode, true);
  }
  return response;
}

/** POST { mode: "pilot" | "management" } — officers with a pilot profile only. */
export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const role = session.user.role as UserRole;
  const profile = await prisma.pilotProfile.findUnique({
    where: { userId: session.user.id },
    select: { id: true },
  });
  const hasPilotProfile = Boolean(profile);
  if (!canUseRoleSwitcher({ role, hasPilotProfile })) {
    return NextResponse.json(
      { error: "Role switching is only available for officers with a pilot profile." },
      { status: 403 },
    );
  }

  const body = (await request.json().catch(() => null)) as { mode?: string } | null;
  if (!isDashboardMode(body?.mode)) {
    return NextResponse.json(
      { error: "mode must be \"pilot\" or \"management\"." },
      { status: 400 },
    );
  }

  const mode = body.mode;
  const response = NextResponse.json({
    ok: true,
    mode,
    homeHref: dashboardHomeForMode(mode),
  });
  applySwitcherCookies(response, mode, true);
  return response;
}
