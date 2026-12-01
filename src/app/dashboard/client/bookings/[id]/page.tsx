import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { ClientBookingDetailView } from "@/components/dashboard/client/bookings/ClientBookingDetailView";
import { DashboardPageLayout } from "@/components/dashboard";
import { getBookingForClient } from "@/lib/bookings/booking";
import {
  getClientProfileByUserId,
  isOnboardingComplete,
} from "@/lib/client/profile";
import "@/styles/client-bookings.css";
import "@/styles/pilot-booking-detail.css";

export const metadata = { title: "Booking details" };

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ accepted?: string }>;
};

export default async function ClientBookingDetailPage({
  params,
  searchParams,
}: PageProps) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "client") {
    redirect("/login");
  }

  const profile = await getClientProfileByUserId(session.user.id);
  if (!profile || !isOnboardingComplete(profile)) {
    redirect("/dashboard/client/onboarding");
  }

  const { id } = await params;
  const query = await searchParams;
  const booking = await getBookingForClient(id, profile.id);

  if (!booking) {
    notFound();
  }

  return (
    <DashboardPageLayout className="pilot-booking-shell">
      <ClientBookingDetailView
        booking={booking}
        acceptedBanner={query.accepted === "1"}
      />
    </DashboardPageLayout>
  );
}
