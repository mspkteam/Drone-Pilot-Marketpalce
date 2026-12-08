import { requirePilotPage } from "@/lib/auth/require-pilot-page";
import { PilotPortfolioView } from "@/components/dashboard/pilot/portfolio/PilotPortfolioView";
import { DashboardPageLayout } from "@/components/dashboard";
import "@/styles/pilot-portfolio.css";

export const metadata = { title: "Portfolio / Flight Gallery" };

export default async function PilotPortfolioPage() {
  await requirePilotPage();

  return (
    <DashboardPageLayout className="pilot-portfolio-shell">
      <PilotPortfolioView />
    </DashboardPageLayout>
  );
}
