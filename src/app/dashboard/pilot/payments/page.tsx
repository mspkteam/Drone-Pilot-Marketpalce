import { requirePilotPage } from "@/lib/auth/require-pilot-page";
import { PilotPaymentsView } from "@/components/dashboard/pilot/payments/PilotPaymentsView";
import { DashboardPageLayout } from "@/components/dashboard";
import { DEFAULT_COMMISSION_RATE } from "@/lib/commission/constants";
import { getPilotProfileByUserId } from "@/lib/pilot/profile";
import "@/styles/pilot-payments.css";

export const metadata = { title: "Payments" };

export default async function PilotPaymentsPage() {
  const { session } = await requirePilotPage();

  const profile = await getPilotProfileByUserId(session.user.id);


  const commissionRatePercent = Math.round(DEFAULT_COMMISSION_RATE * 100);

  return (
    <DashboardPageLayout className="pilot-payments-shell">
      <PilotPaymentsView commissionRatePercent={commissionRatePercent} />
    </DashboardPageLayout>
  );
}
