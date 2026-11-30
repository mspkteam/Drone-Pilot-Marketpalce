import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { DashboardPageLayout } from "@/components/dashboard";
import { PilotSquadronEvidencePage } from "@/components/dashboard/pilot/squadron-voting/PilotSquadronEvidencePage";
import "@/styles/admin-squadron.css";
import "@/styles/pilot-squadron.css";

export const metadata = { title: "Case evidence" };

type PageProps = { params: Promise<{ ballotId: string }> };

export default async function PilotSquadronEvidenceRoute({ params }: PageProps) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "pilot") {
    redirect("/login");
  }

  const { ballotId } = await params;

  return (
    <DashboardPageLayout>
      <PilotSquadronEvidencePage ballotId={ballotId} />
    </DashboardPageLayout>
  );
}
