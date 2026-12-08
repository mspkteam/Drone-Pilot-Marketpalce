import { notFound, redirect } from "next/navigation";
import { requirePilotPage } from "@/lib/auth/require-pilot-page";
import { PilotProposalDetailView } from "@/components/dashboard/pilot/proposals/PilotProposalDetailView";
import { DashboardPageLayout } from "@/components/dashboard";
import { getApplicationForPilot } from "@/lib/applications/application";
import { getPilotProfileByUserId } from "@/lib/pilot/profile";
import "@/styles/pilot-proposals.css";

export const metadata = { title: "Proposal details" };

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function PilotProposalDetailPage({ params }: PageProps) {
  const { session } = await requirePilotPage();

  const profile = await getPilotProfileByUserId(session.user.id);
  if (!profile) {
    redirect("/dashboard/pilot/profile");
  }

  if (profile.status !== "approved") {
    redirect("/dashboard/pilot/proposals");
  }

  const { id } = await params;
  const application = await getApplicationForPilot(id, profile.id);
  if (!application) {
    notFound();
  }

  return (
    <DashboardPageLayout className="pilot-proposals-shell">
      <PilotProposalDetailView initial={application} />
    </DashboardPageLayout>
  );
}
