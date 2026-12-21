import { Suspense } from "react";
import { requirePilotPage } from "@/lib/auth/require-pilot-page";
import { PilotSupportHelpCenter } from "@/components/dashboard/pilot/support/PilotSupportHelpCenter";
import { DashboardPageLayout } from "@/components/dashboard";
import "@/styles/pilot-support.css";

export const metadata = { title: "Support & Help Center" };

export default async function PilotSupportPage() {
  await requirePilotPage();

  return (
    <DashboardPageLayout className="pilot-support-shell">
      <Suspense fallback={<p>Loading support…</p>}>
        <PilotSupportHelpCenter />
      </Suspense>
    </DashboardPageLayout>
  );
}
