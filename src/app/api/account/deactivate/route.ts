import { NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  deactivateUserAccount,
  getAccountReactivationDays,
} from "@/lib/account/deactivation";
import { prisma } from "@/lib/db";

export async function POST() {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, status: true },
    });
    if (!user || (user.role !== "pilot" && user.role !== "client")) {
      return NextResponse.json(
        { error: "Only pilot or client accounts can self-deactivate." },
        { status: 403 },
      );
    }
    if (user.status === "deactivated") {
      return NextResponse.json(
        { error: "Account is already deactivated." },
        { status: 400 },
      );
    }

    const graceDays = await getAccountReactivationDays();
    await deactivateUserAccount(userId);
    return NextResponse.json({
      ok: true,
      graceDays,
      message: `Account deactivated. Sign in again within ${graceDays} days to restore your account.`,
    });
  } catch {
    return NextResponse.json({ error: "Could not deactivate account." }, { status: 500 });
  }
}
