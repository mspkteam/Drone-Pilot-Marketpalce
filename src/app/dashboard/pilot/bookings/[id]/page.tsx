import { notFound, redirect } from "next/navigation";
import { requirePilotPage } from "@/lib/auth/require-pilot-page";
import { PilotBookingDetailView } from "@/components/dashboard/pilot/bookings/PilotBookingDetailView";
import { DashboardPageLayout } from "@/components/dashboard";
import { getBookingForPilot } from "@/lib/bookings/booking";
import {
  getPilotProfileByUserId,
  isOnboardingComplete,
} from "@/lib/pilot/profile";
import "@/styles/pilot-booking-detail.css";

export const metadata = { title: "Contract details" };

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function PilotBookingDetailPage({ params }: PageProps) {
  const { session } = await requirePilotPage();

  const profile = await getPilotProfileByUserId(session.user.id);
  if (!profile || !isOnboardingComplete(profile) || profile.status !== "approved") {
    redirect("/dashboard/pilot/contracts");
  }

  const { id } = await params;
  const booking = await getBookingForPilot(id, profile.id);

  if (!booking) {
    notFound();
  }

  return (
    <DashboardPageLayout className="pilot-booking-shell">
      <PilotBookingDetailView booking={booking} />
    </DashboardPageLayout>
  );
}
