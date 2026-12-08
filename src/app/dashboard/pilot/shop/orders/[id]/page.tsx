import { notFound, redirect } from "next/navigation";
import { requirePilotPage } from "@/lib/auth/require-pilot-page";
import { PilotUniformOrderDetail } from "@/components/shop/PilotUniformOrderDetail";
import { DashboardPageLayout } from "@/components/dashboard";
import { getOrderForUser } from "@/lib/shop/shop";
import { getPilotProfileByUserId } from "@/lib/pilot/profile";
import "@/styles/pilot-shop.css";

type PageProps = { params: Promise<{ id: string }> };

export default async function PilotShopOrderDetailPage({ params }: PageProps) {
  const { session } = await requirePilotPage();

  const profile = await getPilotProfileByUserId(session.user.id);
  if (!profile) {
    redirect("/dashboard/pilot/profile");
  }

  const { id } = await params;
  const order = await getOrderForUser(id, session.user.id);
  if (!order) {
    notFound();
  }

  return (
    <DashboardPageLayout className="pilot-shop-shell">
      <PilotUniformOrderDetail initialOrder={order} />
    </DashboardPageLayout>
  );
}
