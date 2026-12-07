import type { NextAuthConfig } from "next-auth";
import {
  canAccessAdminPath,
  canAccessDashboard,
  getDashboardTypeFromPath,
  resolveDashboardHome,
} from "@/lib/auth/permissions";
import {
  DASHBOARD_MODE_COOKIE,
  HAS_PILOT_PROFILE_COOKIE,
} from "@/lib/auth/dashboard-mode";
import { getAuthSecret } from "@/lib/auth/secret";
import type { UserRole } from "@/types/roles";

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

      const accessContext = {
        hasPilotProfile:
          Boolean(auth?.user?.hasPilotProfile) ||
          request.cookies.get(HAS_PILOT_PROFILE_COOKIE)?.value === "1",
        dashboardModeCookie: request.cookies.get(DASHBOARD_MODE_COOKIE)?.value,
      };

      const dashboardType = getDashboardTypeFromPath(pathname);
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
