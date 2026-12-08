import { requirePilotPage } from "@/lib/auth/require-pilot-page";
import { PilotInstructorDashboard } from "@/components/dashboard/pilot/instructor/PilotInstructorDashboard";
import { DashboardPageLayout } from "@/components/dashboard";
import { getPilotProfileByUserId } from "@/lib/pilot/profile";
import "@/styles/pilot-instructor.css";

export const metadata = { title: "Instructor Membership" };

export default async function PilotInstructorPage() {
  const { session } = await requirePilotPage();

  const profile = await getPilotProfileByUserId(session.user.id);


  return (
    <DashboardPageLayout className="pilot-instructor-shell">
      <PilotInstructorDashboard />
    </DashboardPageLayout>
  );
}
