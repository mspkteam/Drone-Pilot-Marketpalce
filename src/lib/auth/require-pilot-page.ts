import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { requirePilotSession } from "@/lib/auth/require-pilot";
import { isAdminRole, type UserRole } from "@/types/roles";
import type { Session } from "next-auth";

/**
 * Page-level gate for /dashboard/pilot/*.
 * Honors Pilot mode for officers with a PilotProfile (same session — no logout).
 */
export async function requirePilotPage(): Promise<{
  session: Session;
  userId: string;
}> {
  const gate = await requirePilotSession();
  if (gate.ok) {
    return { session: gate.session, userId: gate.userId };
  }

  if (gate.status === 401) {
    redirect("/login");
  }

  const session = await auth();
  const role = session?.user?.role as UserRole | undefined;
  if (role && isAdminRole(role)) {
    // Usually management mode — send them back to ops, not the login screen.
    redirect("/dashboard/admin");
  }
  if (role === "client") {
    redirect("/dashboard/client");
  }
  redirect("/login");
}
