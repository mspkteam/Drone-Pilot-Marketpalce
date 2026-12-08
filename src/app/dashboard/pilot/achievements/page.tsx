import { redirect } from "next/navigation";
import { requirePilotPage } from "@/lib/auth/require-pilot-page";
import { PilotAchievementsView } from "@/components/dashboard/pilot/achievements/PilotAchievementsView";
import { DashboardPageLayout } from "@/components/dashboard";
import { getPilotProfileByUserId } from "@/lib/pilot/profile";
import "@/styles/pilot-achievements.css";

export const metadata = { title: "Digital Wings" };

export default async function PilotAchievementsPage() {
  const { session } = await requirePilotPage();

  const profile = await getPilotProfileByUserId(session.user.id);
  if (!profile) {
    redirect("/dashboard/pilot/profile");
  }

  return (
    <DashboardPageLayout className="pilot-achievements-shell">
      <PilotAchievementsView />
    </DashboardPageLayout>
  );
}
