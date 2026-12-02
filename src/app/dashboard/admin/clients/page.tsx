import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminClientsPanel } from "@/components/admin/AdminClientsPanel";
import { DashboardPageLayout } from "@/components/dashboard";
import { isAdminRole, type UserRole } from "@/types/roles";
import "@/styles/admin-queue.css";

export const metadata = { title: "Client Approvals" };

/** Dedicated queue to approve client profiles still in draft / pending review. */
export default async function AdminClientsPage() {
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
            <h1 className="admin-queue-title">Client approvals</h1>
            <p className="admin-queue-subtitle">
              Approve client profiles that are still draft or pending review.
              Full roster editing stays under Users. Job posts are approved in
              Job Approval.
            </p>
          </div>
          <Link
            href="/dashboard/admin/users?role=client"
            className="admin-queue-header-link"
          >
            Open client roster →
          </Link>
        </header>
        <AdminClientsPanel />
      </div>
    </DashboardPageLayout>
  );
}
