import { requirePilotPage } from "@/lib/auth/require-pilot-page";
import { ClientDisputesList } from "@/components/dashboard/client/disputes/ClientDisputesList";
import { DashboardPageLayout } from "@/components/dashboard";
import { getPilotProfileByUserId } from "@/lib/pilot/profile";
import "@/styles/client-disputes.css";

export const metadata = { title: "Disputes" };

export default async function PilotDisputesPage() {
  const { session } = await requirePilotPage();

  const profile = await getPilotProfileByUserId(session.user.id);


  return (
    <DashboardPageLayout className="client-disputes-shell">
      <ClientDisputesList
        apiPath="/api/pilot/disputes"
        detailBase="/dashboard/pilot/disputes"
        bookingsHref="/dashboard/pilot/contracts"
        counterpartLabel="Client"
      />
    </DashboardPageLayout>
  );
}
