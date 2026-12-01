import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ClientBookingsList } from "@/components/dashboard/client/bookings/ClientBookingsList";
import { DashboardPageLayout } from "@/components/dashboard";
import {
  getClientProfileByUserId,
  isOnboardingComplete,
} from "@/lib/client/profile";
import "@/styles/client-bookings.css";

export const metadata = { title: "Bookings" };

export default async function ClientBookingsPage() {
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
      <ClientBookingsList />
    </DashboardPageLayout>
  );
}
