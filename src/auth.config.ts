import type { NextAuthConfig } from "next-auth";
import { NextResponse } from "next/server";
import {
  canAccessAdminPath,
  canAccessDashboard,
  getDashboardTypeFromPath,
  resolveDashboardHome,
} from "@/lib/auth/permissions";
import {
  canUseRoleSwitcher,
  DASHBOARD_MODE_COOKIE,
  dashboardModeCookieOptions,
  HAS_PILOT_PROFILE_COOKIE,
  resolveDashboardMode,
  type DashboardMode,
} from "@/lib/auth/dashboard-mode";
import { getAuthSecret } from "@/lib/auth/secret";
import type { UserRole } from "@/types/roles";

/** Deep-link / email CTA: flip Pilot↔Management cookie then re-enter the same URL. */
function redirectWithDashboardMode(
  request: Request & { nextUrl: URL },
  mode: DashboardMode,
) {
  const response = NextResponse.redirect(request.nextUrl);
  const opts = dashboardModeCookieOptions(mode);
  response.cookies.set(opts.name, opts.value, {
    httpOnly: opts.httpOnly,
    sameSite: opts.sameSite,
    path: opts.path,
    secure: opts.secure,
    maxAge: opts.maxAge,
  });
  return response;
}

/**
 * Edge-safe Auth.js config (no Prisma).
 * Used by middleware. Extended in auth.ts with the Credentials provider.
 */
export const authConfig = {
  secret: getAuthSecret(),
  pages: {
    signIn: "/login",
  },
  providers: [],
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60,
  },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id!;
        token.role = user.role;
        if (typeof user.hasPilotProfile === "boolean") {
          token.hasPilotProfile = user.hasPilotProfile;
        }
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as UserRole;
        session.user.hasPilotProfile = Boolean(token.hasPilotProfile);
      }
      return session;
    },
    authorized({ auth, request }) {
      const { pathname } = request.nextUrl;
      const isLoggedIn = !!auth?.user;
      const role = auth?.user?.role as UserRole | undefined;

      if (!pathname.startsWith("/dashboard")) {
        return true;
      }

      if (!isLoggedIn) {
        return false;
      }

      if (!role) {
        return false;
      }

      const hasPilotProfile =
        Boolean(auth?.user?.hasPilotProfile) ||
        request.cookies.get(HAS_PILOT_PROFILE_COOKIE)?.value === "1";
      const accessContext = {
        hasPilotProfile,
        dashboardModeCookie: request.cookies.get(DASHBOARD_MODE_COOKIE)?.value,
      };

      const dashboardType = getDashboardTypeFromPath(pathname);
      const canSwitch = canUseRoleSwitcher({ role, hasPilotProfile });
      const mode = resolveDashboardMode({
        role,
        hasPilotProfile,
        cookieValue: accessContext.dashboardModeCookie,
      });

      // Email / bookmark deep links: auto-enter the matching dashboard mode
      // instead of bouncing officers to the opposite home.
      if (
        canSwitch &&
        dashboardType === "pilot" &&
        mode === "management"
      ) {
        return redirectWithDashboardMode(request, "pilot");
      }
      if (canSwitch && dashboardType === "admin" && mode === "pilot") {
        return redirectWithDashboardMode(request, "management");
      }

      if (dashboardType && !canAccessDashboard(role, dashboardType, accessContext)) {
        return Response.redirect(
          new URL(resolveDashboardHome(role, accessContext), request.nextUrl),
        );
      }

      if (dashboardType === "admin" && !canAccessAdminPath(role, pathname)) {
        return Response.redirect(new URL("/dashboard/admin", request.nextUrl));
      }

      return true;
    },
  },
  trustHost: true,
} satisfies NextAuthConfig;
