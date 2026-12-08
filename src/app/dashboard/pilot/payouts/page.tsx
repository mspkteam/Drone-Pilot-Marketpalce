import { requirePilotPage } from "@/lib/auth/require-pilot-page";
import { PilotPayoutSetupView } from "@/components/dashboard/pilot/payouts/PilotPayoutSetupView";
import { DashboardPageLayout } from "@/components/dashboard";
import "@/styles/pilot-payouts.css";

export const metadata = { title: "Payout setup" };

export default async function PilotPayoutsPage() {
  await requirePilotPage();

  return (
    <DashboardPageLayout className="pilot-payouts-shell">
      <PilotPayoutSetupView />
    </DashboardPageLayout>
  );
}
