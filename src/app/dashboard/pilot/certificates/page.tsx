import { redirect } from "next/navigation";
import { requirePilotPage } from "@/lib/auth/require-pilot-page";
import { PilotCertificatesView } from "@/components/dashboard/pilot/certificates/PilotCertificatesView";
import { DashboardPageLayout } from "@/components/dashboard";
import { getPilotProfileByUserId } from "@/lib/pilot/profile";
import "@/styles/pilot-certificates.css";

export const metadata = { title: "Certificates" };

export default async function PilotCertificatesPage() {
  const { session } = await requirePilotPage();

  const profile = await getPilotProfileByUserId(session.user.id);
  if (!profile) {
    redirect("/dashboard/pilot/profile");
  }

  return (
    <DashboardPageLayout className="pilot-certificates-shell">
      <PilotCertificatesView />
    </DashboardPageLayout>
  );
}
