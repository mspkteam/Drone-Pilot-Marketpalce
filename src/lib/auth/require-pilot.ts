import { auth } from "@/auth";
import type { Session } from "next-auth";
import { prisma } from "@/lib/db";

export async function requirePilotSession(): Promise<
  | { ok: true; session: Session; userId: string }
  | { ok: false; status: 401 | 403; error: string }
> {
  const session = await auth();

  if (!session?.user?.id) {
    return { ok: false, status: 401, error: "Authentication required." };
  }

  if (session.user.role === "pilot") {
    return { ok: true, session, userId: session.user.id };
  }

  // Org-appointed leaders may hold moderator/admin login while keeping a pilot profile.
  if (
    session.user.role === "moderator" ||
    session.user.role === "admin" ||
    session.user.role === "super_admin"
  ) {
    const pilot = await prisma.pilotProfile.findFirst({
      where: { userId: session.user.id },
      select: { id: true },
    });
    if (pilot) {
      return { ok: true, session, userId: session.user.id };
    }
  }

  return { ok: false, status: 403, error: "Pilot access only." };
}
