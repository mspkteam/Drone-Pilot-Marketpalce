import { notFound, redirect } from "next/navigation";
import { requirePilotPage } from "@/lib/auth/require-pilot-page";
import { ClientDisputeDetail } from "@/components/dashboard/client/disputes/ClientDisputeDetail";
import { DashboardPageLayout } from "@/components/dashboard";
import { getDisputeForPilot } from "@/lib/disputes/dispute";
import { getPilotProfileByUserId } from "@/lib/pilot/profile";
import "@/styles/client-disputes.css";

export const metadata = { title: "Dispute details" };

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function PilotDisputeDetailPage({ params }: PageProps) {
  const { session } = await requirePilotPage();

  const profile = await getPilotProfileByUserId(session.user.id);
  if (!profile) {
    redirect("/dashboard/pilot/profile");
  }

  const { id } = await params;
  const result = await getDisputeForPilot(id, profile.id, session.user.id);

  if (!result.ok) {
    if (result.status === 404) notFound();
    redirect("/dashboard/pilot/disputes");
  }

  return (
    <DashboardPageLayout className="client-disputes-shell">
      <ClientDisputeDetail
        dispute={result.dispute}
        listHref="/dashboard/pilot/disputes"
        bookingsBase="/dashboard/pilot/bookings"
        actor="pilot"
      />
    </DashboardPageLayout>
  );
}
