import { requirePilotPage } from "@/lib/auth/require-pilot-page";
import { PilotReviewsView } from "@/components/dashboard/pilot/reviews/PilotReviewsView";
import { DashboardPageLayout } from "@/components/dashboard";
import "@/styles/pilot-reviews.css";

export const metadata = { title: "Reviews" };

export default async function PilotReviewsPage() {
  await requirePilotPage();

  return (
    <DashboardPageLayout className="pilot-reviews-shell">
      <PilotReviewsView />
    </DashboardPageLayout>
  );
}
