import { requirePilotPage } from "@/lib/auth/require-pilot-page";
import { DashboardPageLayout } from "@/components/dashboard";
import { PilotSquadronEvidencePage } from "@/components/dashboard/pilot/squadron-voting/PilotSquadronEvidencePage";
import "@/styles/admin-squadron.css";
import "@/styles/pilot-squadron.css";

export const metadata = { title: "Case evidence" };

type PageProps = { params: Promise<{ ballotId: string }> };

export default async function PilotSquadronEvidenceRoute({ params }: PageProps) {
  await requirePilotPage();

  const { ballotId } = await params;

  return (
    <DashboardPageLayout>
      <PilotSquadronEvidencePage ballotId={ballotId} />
    </DashboardPageLayout>
  );
}
