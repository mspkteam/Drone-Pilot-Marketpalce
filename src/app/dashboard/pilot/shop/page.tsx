import { redirect } from "next/navigation";
import { requirePilotPage } from "@/lib/auth/require-pilot-page";
import { PilotUniformShop } from "@/components/shop/PilotUniformShop";
import { DashboardPageLayout } from "@/components/dashboard";
import { getPilotProfileByUserId } from "@/lib/pilot/profile";
import "@/styles/pilot-shop.css";

export const metadata = { title: "Uniform & Insignia Shop" };

export default async function PilotShopPage() {
  const { session } = await requirePilotPage();

  const profile = await getPilotProfileByUserId(session.user.id);
  if (!profile) {
    redirect("/dashboard/pilot/profile");
  }

  return (
    <DashboardPageLayout className="pilot-shop-shell">
      <PilotUniformShop />
    </DashboardPageLayout>
  );
}
