import { requirePilotPage } from "@/lib/auth/require-pilot-page";
import { PilotBackgroundCheckView } from "@/components/dashboard/pilot/background-check/PilotBackgroundCheckView";
import { DashboardPageLayout } from "@/components/dashboard";
import "@/styles/background-check.css";

export const metadata = { title: "Background Check" };

export default async function PilotBackgroundCheckPage() {
  await requirePilotPage();

  return (
    <DashboardPageLayout className="bgc-shell">
      <PilotBackgroundCheckView />
    </DashboardPageLayout>
  );
}
