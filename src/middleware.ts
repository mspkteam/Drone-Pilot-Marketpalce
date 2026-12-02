import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { authConfig } from "@/auth.config";
import { getAuthSecret } from "@/lib/auth/secret";
import { isPublicMarketingPathAllowed } from "@/lib/public-access";

function isProductionRuntime(): boolean {
  return (
    process.env.VERCEL_ENV === "production" ||
    process.env.NODE_ENV === "production"
  );
}

function marketingPathGuard(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname.startsWith("/dashboard")) {
    return null;
  }

  if (isPublicMarketingPathAllowed(pathname)) {
    return null;
  }

  const url = req.nextUrl.clone();
  url.pathname = "/";
  url.searchParams.set("locked", "1");
  return NextResponse.redirect(url);
}

/** Local/dev only: marketing lock still applies; dashboard is not session-gated. */
async function middlewareWithoutAuth(req: NextRequest) {
  const blocked = marketingPathGuard(req);
  if (blocked) {
    return blocked;
  }

  return NextResponse.next();
}

/**
 * Production fail-closed: never serve /dashboard without AUTH_SECRET.
 * APIs still use their own session helpers; this blocks the HTML shell.
 */
async function middlewareMissingAuthSecret(req: NextRequest) {
  if (req.nextUrl.pathname.startsWith("/dashboard")) {
    return new NextResponse(
      "Server misconfigured: AUTH_SECRET (or NEXTAUTH_SECRET) is required.",
      {
        status: 503,
        headers: { "content-type": "text/plain; charset=utf-8" },
      },
    );
  }

  const blocked = marketingPathGuard(req);
  if (blocked) {
    return blocked;
  }

  return NextResponse.next();
}

const { auth } = NextAuth(authConfig);

const middlewareWithAuth = auth((req) => marketingPathGuard(req) ?? undefined);

const authSecret = getAuthSecret();

export default authSecret
  ? middlewareWithAuth
  : isProductionRuntime()
    ? middlewareMissingAuthSecret
    : middlewareWithoutAuth;

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)",
  ],
};
