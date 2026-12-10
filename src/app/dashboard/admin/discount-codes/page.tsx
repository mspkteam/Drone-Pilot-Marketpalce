import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminDiscountCodesPortal } from "@/components/admin/discount-codes/AdminDiscountCodesPortal";
import { DashboardPageLayout } from "@/components/dashboard";
import { isAdminRole, type UserRole } from "@/types/roles";
import "@/styles/admin-dashboard.css";
import "@/styles/admin-discount-codes.css";

export const metadata = { title: "Discount Codes" };

export default async function AdminDiscountCodesPage() {
  const session = await auth();
  const role = session?.user?.role as UserRole | undefined;
  if (!session?.user?.id || !role || !isAdminRole(role)) {
    redirect("/login");
  }

  return (
    <DashboardPageLayout className="admin-discount-shell">
      <AdminDiscountCodesPortal />
    </DashboardPageLayout>
  );
}
