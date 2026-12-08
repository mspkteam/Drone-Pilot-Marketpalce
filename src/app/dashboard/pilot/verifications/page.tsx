import { requirePilotPage } from "@/lib/auth/require-pilot-page";
import { PilotVerificationDocumentsView } from "@/components/dashboard/pilot/verifications/PilotVerificationDocumentsView";
import { DashboardPageLayout } from "@/components/dashboard";
import "@/styles/pilot-verifications.css";

export const metadata = { title: "Identity & License Verification" };

export default async function PilotVerificationsPage() {
  await requirePilotPage();

  return (
    <DashboardPageLayout className="pilot-verification-shell">
      <PilotVerificationDocumentsView />
    </DashboardPageLayout>
  );
}
