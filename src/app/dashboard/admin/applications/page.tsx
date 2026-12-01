import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminApplicationsPanel } from "@/components/admin/AdminApplicationsPanel";
import { DashboardPageLayout } from "@/components/dashboard";
import { isAdminRole, type UserRole } from "@/types/roles";
import "@/styles/admin-queue.css";

export const metadata = { title: "Applications" };

export default async function AdminApplicationsPage() {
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
            <h1 className="admin-queue-title">Applications</h1>
            <p className="admin-queue-subtitle">
              View all pilot bids and applications across jobs.
            </p>
          </div>
        </header>
        <AdminApplicationsPanel />
      </div>
    </DashboardPageLayout>
  );
}
