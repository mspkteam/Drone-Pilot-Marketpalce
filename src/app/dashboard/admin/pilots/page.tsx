import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminPilotsPanel } from "@/components/admin/AdminPilotsPanel";
import { DashboardPageLayout } from "@/components/dashboard";
import { isAdminRole, type UserRole } from "@/types/roles";
import "@/styles/admin-approvals.css";

export const metadata = { title: "Pilot Approvals" };

export default async function AdminPilotsPage() {
  const session = await auth();
  const role = session?.user?.role as UserRole | undefined;
  if (!session?.user?.id || !role || !isAdminRole(role)) {
    redirect("/login");
  }

  return (
    <DashboardPageLayout className="admin-approvals-shell">
      <AdminPilotsPanel />
    </DashboardPageLayout>
  );
}
