import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminBookingsPanel } from "@/components/admin/AdminBookingsPanel";
import { DashboardPageLayout } from "@/components/dashboard";
import { isAdminRole, type UserRole } from "@/types/roles";
import "@/styles/admin-queue.css";

export const metadata = { title: "Bookings" };

export default async function AdminBookingsPage() {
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
            <h1 className="admin-queue-title">Bookings</h1>
            <p className="admin-queue-subtitle">
              Monitor and support booking lifecycle across the platform.
            </p>
          </div>
        </header>
        <AdminBookingsPanel />
      </div>
    </DashboardPageLayout>
  );
}
