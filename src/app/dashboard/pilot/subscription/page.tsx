import { requirePilotPage } from "@/lib/auth/require-pilot-page";
import { PilotSubscriptionView } from "@/components/dashboard/pilot/subscription/PilotSubscriptionView";
import { DashboardPageLayout } from "@/components/dashboard";
import { getPilotProfileByUserId } from "@/lib/pilot/profile";
import "@/styles/pilot-subscription.css";

export const metadata = { title: "Membership" };

export default async function PilotSubscriptionPage() {
  const { session } = await requirePilotPage();

  const profile = await getPilotProfileByUserId(session.user.id);


  return (
    <DashboardPageLayout className="pilot-subscription-shell">
      <PilotSubscriptionView />
    </DashboardPageLayout>
  );
}
