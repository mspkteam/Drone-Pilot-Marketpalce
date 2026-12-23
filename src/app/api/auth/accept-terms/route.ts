import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { recordTermsAcceptance } from "@/lib/compliance/chargeback-evidence";
import { getRequestIp } from "@/lib/compliance/request-ip";
import { prisma } from "@/lib/db";
import { getDashboardHomeForRole } from "@/lib/auth/permissions";
import type { UserRole } from "@/types/roles";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const body = await request.json();
    if (body?.acceptedTerms !== true) {
      return NextResponse.json(
        { error: "You must accept the Terms and Conditions to continue." },
        { status: 400 },
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, email: true, role: true },
    });
    if (!user) {
      return NextResponse.json({ error: "Account not found." }, { status: 404 });
    }

    await recordTermsAcceptance({
      userId: user.id,
      email: user.email,
      ipAddress: getRequestIp(request),
      method: "reaccept_checkbox",
    });

    return NextResponse.json({
      ok: true,
      redirectTo: getDashboardHomeForRole(user.role as UserRole),
    });
  } catch (error) {
    console.error("[auth] accept terms failed:", error);
    return NextResponse.json(
      { error: "Could not record Terms acceptance." },
      { status: 500 },
    );
  }
}
