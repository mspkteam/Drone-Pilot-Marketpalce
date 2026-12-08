import { requirePilotPage } from "@/lib/auth/require-pilot-page";
import { PilotRequestWingsView } from "@/components/dashboard/pilot/verifications/PilotRequestWingsView";
import { DashboardPageLayout } from "@/components/dashboard";
import { getPilotProfileByUserId } from "@/lib/pilot/profile";
import "@/styles/pilot-verifications.css";
import "@/styles/pilot-request-wings.css";

export const metadata = { title: "Request Wings" };

export default async function PilotRequestWingsPage() {
  const { session } = await requirePilotPage();

  const profile = await getPilotProfileByUserId(session.user.id);


  return (
    <DashboardPageLayout className="pilot-request-wings-shell">
      <PilotRequestWingsView />
    </DashboardPageLayout>
  );
}
