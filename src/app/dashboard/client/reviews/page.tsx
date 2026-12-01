import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ClientReviewsView } from "@/components/dashboard/client/reviews/ClientReviewsView";
import { DashboardPageLayout } from "@/components/dashboard";
import {
  getClientProfileByUserId,
  isOnboardingComplete,
} from "@/lib/client/profile";
import "@/styles/client-bookings.css";

export const metadata = { title: "Reviews" };

export default async function ClientReviewsPage() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "client") {
    redirect("/login");
  }

  const profile = await getClientProfileByUserId(session.user.id);
  if (!isOnboardingComplete(profile)) {
    redirect("/dashboard/client/onboarding");
  }

  return (
    <DashboardPageLayout className="client-bookings-shell">
      <ClientReviewsView />
    </DashboardPageLayout>
  );
}
