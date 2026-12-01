import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminWaitlistPanel } from "@/components/admin/AdminWaitlistPanel";
import { DashboardPageLayout } from "@/components/dashboard";
import { countWaitlistSubscribers } from "@/lib/waitlist/waitlist";
import { isAdminRole, type UserRole } from "@/types/roles";
import "@/styles/admin-queue.css";

export const metadata = { title: "Waitlist" };

export default async function AdminWaitlistPage() {
  const session = await auth();
  const role = session?.user?.role as UserRole | undefined;
  if (!session?.user?.id || !role || !isAdminRole(role)) {
    redirect("/login");
  }

  const subscriberCount = await countWaitlistSubscribers();

  return (
    <DashboardPageLayout className="admin-queue-shell">
      <div className="admin-queue-page">
        <header className="admin-queue-header">
          <div>
            <h1 className="admin-queue-title">Waitlist</h1>
            <p className="admin-queue-subtitle">
              Pre-launch signups and launch funnel interest by role and region.
            </p>
          </div>
        </header>
        <p className="admin-queue-meta">
          {subscriberCount} active subscriber{subscriberCount === 1 ? "" : "s"} on
          the waitlist.
        </p>
        <AdminWaitlistPanel />
      </div>
    </DashboardPageLayout>
  );
}
