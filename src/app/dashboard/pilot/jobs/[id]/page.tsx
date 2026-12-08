import { notFound, redirect } from "next/navigation";
import { requirePilotPage } from "@/lib/auth/require-pilot-page";
import { PilotJobDetailView } from "@/components/dashboard/pilot/marketplace/PilotJobDetailView";
import { DashboardPageLayout } from "@/components/dashboard";
import { getOpenJobForPilot } from "@/lib/applications/application";
import { getPilotProfileByUserId } from "@/lib/pilot/profile";
import "@/styles/pilot-marketplace.css";
import "@/styles/pilot-proposals.css";

export const metadata = { title: "Job details" };

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function PilotJobDetailPage({ params }: PageProps) {
  const { session } = await requirePilotPage();

  const profile = await getPilotProfileByUserId(session.user.id);
  if (!profile) {
    redirect("/dashboard/pilot/profile");
  }

  if (profile.status !== "approved") {
    redirect("/dashboard/pilot/jobs");
  }

  const { id } = await params;
  const result = await getOpenJobForPilot(id, profile.id);
  if (!result) {
    notFound();
  }

  return (
    <DashboardPageLayout className="pilot-marketplace-shell">
      <PilotJobDetailView detail={result} />
    </DashboardPageLayout>
  );
}
