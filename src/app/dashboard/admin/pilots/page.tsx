import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminPilotsPanel } from "@/components/admin/AdminPilotsPanel";
import { DashboardPageLayout } from "@/components/dashboard";
import { isAdminRole, type UserRole } from "@/types/roles";
import "@/styles/admin-queue.css";

export const metadata = { title: "Pilot Approvals" };

/** Dedicated queue to approve / reject pilot profiles pending review. */
export default async function AdminPilotsPage() {
  const session = await auth();
  const role = session?.user?.role as UserRole | undefined;
  if (!session?.user?.id || !role || !isAdminRole(role)) {
    redirect("/login");
  }

  return (
    <DashboardPageLayout className="admin-queue-shell">
      <div className="admin-queue-page">
        <header className="admin-queue-header">
          <div>
            <h1 className="admin-queue-title">Pilot approvals</h1>
            <p className="admin-queue-subtitle">
              Review pilots in pending review and approve or reject their
              profiles. Full roster editing stays under Users.
            </p>
          </div>
          <Link
            href="/dashboard/admin/users?role=pilot"
            className="admin-queue-header-link"
          >
            Open pilot roster →
          </Link>
        </header>
        <AdminPilotsPanel />
      </div>
    </DashboardPageLayout>
  );
}
