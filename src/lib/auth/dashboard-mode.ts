import { isAdminRole, type UserRole } from "@/types/roles";

export const DASHBOARD_MODE_COOKIE = "ras_dashboard_mode";
/** Set when an elevated user also has a PilotProfile (middleware-safe). */
export const HAS_PILOT_PROFILE_COOKIE = "ras_has_pilot_profile";

export type DashboardMode = "pilot" | "management";

export function isDashboardMode(value: string | null | undefined): value is DashboardMode {
  return value === "pilot" || value === "management";
}

export function canUseRoleSwitcher(input: {
  role: UserRole;
  hasPilotProfile: boolean;
}): boolean {
  return input.hasPilotProfile && isAdminRole(input.role);
}

/** Default mode when cookie is missing. */
export function defaultDashboardMode(input: {
  role: UserRole;
  hasPilotProfile: boolean;
}): DashboardMode {
  if (canUseRoleSwitcher(input)) return "management";
  if (input.role === "pilot") return "pilot";
  return "management";
}

export function resolveDashboardMode(input: {
  role: UserRole;
  hasPilotProfile: boolean;
  cookieValue?: string | null;
}): DashboardMode {
  if (!canUseRoleSwitcher(input)) {
    return input.role === "pilot" ? "pilot" : "management";
  }
  if (isDashboardMode(input.cookieValue)) return input.cookieValue;
  return "management";
}

export function dashboardHomeForMode(mode: DashboardMode): string {
  return mode === "pilot" ? "/dashboard/pilot" : "/dashboard/admin";
}

export function dashboardModeCookieOptions(mode: DashboardMode) {
  return {
    name: DASHBOARD_MODE_COOKIE,
    value: mode,
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30,
  };
}

export function hasPilotProfileCookieOptions(hasPilotProfile: boolean) {
  return {
    name: HAS_PILOT_PROFILE_COOKIE,
    value: hasPilotProfile ? "1" : "0",
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 30,
  };
}
