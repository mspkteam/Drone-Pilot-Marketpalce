import { requirePilotPage } from "@/lib/auth/require-pilot-page";
import { PilotAccountSettings } from "@/components/dashboard/pilot/settings/PilotAccountSettings";
import { DashboardPageLayout } from "@/components/dashboard";
import "@/styles/pilot-settings.css";

export const metadata = { title: "Pilot Settings" };

export default async function PilotSettingsPage() {
  await requirePilotPage();

  return (
    <DashboardPageLayout className="pilot-settings-shell">
      <PilotAccountSettings />
    </DashboardPageLayout>
  );
}
