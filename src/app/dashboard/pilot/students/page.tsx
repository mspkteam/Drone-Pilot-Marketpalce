import { redirect } from "next/navigation";
import { requirePilotPage } from "@/lib/auth/require-pilot-page";
import { DashboardPageLayout } from "@/components/dashboard";
import { PilotInstructorStudentsView } from "@/components/dashboard/pilot/instructor/PilotInstructorStudentsView";
import { getPilotProfileByUserId } from "@/lib/pilot/profile";
import "@/styles/pilot-instructor.css";

export const metadata = { title: "Students" };

export default async function PilotStudentsPage() {
  const { session } = await requirePilotPage();

  const profile = await getPilotProfileByUserId(session.user.id);

  if (!profile?.instructorAddonActive) {
    redirect("/dashboard/pilot/instructor");
  }

  return (
    <DashboardPageLayout className="pilot-instructor-shell">
      <PilotInstructorStudentsView />
    </DashboardPageLayout>
  );
}
