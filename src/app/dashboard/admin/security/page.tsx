import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminTwoFactorPanel } from "@/components/admin/security/AdminTwoFactorPanel";
import { DashboardPageLayout } from "@/components/dashboard";
import { isAdminRole, type UserRole } from "@/types/roles";

export const metadata = { title: "Admin security" };

export default async function AdminSecurityPage() {
  const session = await auth();
  const role = session?.user?.role as UserRole | undefined;
  if (!session?.user?.id || !role || !isAdminRole(role)) {
    redirect("/login");
  }

  return (
    <DashboardPageLayout>
      <header className="mb-6">
        <p className="text-xs font-semibold tracking-[0.14em] text-[var(--color-muted)]">
          ADMIN / SECURITY
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-[var(--color-text)]">
          Two-factor authentication
        </h1>
        <p className="ras-help mt-2 max-w-2xl">
          Protect admin sign-in with an authenticator app (Google Authenticator,
          1Password, Authy, etc.). This does not change Stripe payment Checkout.
        </p>
      </header>
      <AdminTwoFactorPanel />
    </DashboardPageLayout>
  );
}
