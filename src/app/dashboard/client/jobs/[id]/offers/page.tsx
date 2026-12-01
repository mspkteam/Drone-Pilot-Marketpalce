import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/auth";
import { ClientJobOffers } from "@/components/client/ClientJobOffers";
import { DashboardPageLayout } from "@/components/dashboard";
import { JobStatusBadge } from "@/components/jobs/JobStatusBadge";
import { jobAcceptsApplications } from "@/lib/bookings/status";
import {
  getClientProfileByUserId,
  isOnboardingComplete,
} from "@/lib/client/profile";
import { getJobForClient, toJobDto } from "@/lib/jobs/job";
import type { JobStatus } from "@/types/job";
import "@/styles/client-bookings.css";

export const metadata = { title: "Job offers" };

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function ClientJobOffersPage({ params }: PageProps) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "client") {
    redirect("/login");
  }

  const profile = await getClientProfileByUserId(session.user.id);
  if (!profile || !isOnboardingComplete(profile)) {
    redirect("/dashboard/client/onboarding");
  }

  const { id } = await params;
  const job = await getJobForClient(id, profile.id);
  if (!job) {
    notFound();
  }

  const jobDto = toJobDto(job);
  const canReviewOffers =
    jobAcceptsApplications(job.status) || job.status === "assigned";

  return (
    <DashboardPageLayout className="client-bookings-shell">
      <div className="client-bookings-page">
        <header className="client-bookings-header">
          <div className="client-bookings-heading">
            <Link
              href={`/dashboard/client/jobs/${job.id}`}
              className="client-bookings-back"
            >
              ← Back to project
            </Link>
            <h1 className="client-bookings-title">Pilot offers</h1>
            <p className="client-bookings-subtitle">
              Review bids for “{job.title}”.
            </p>
          </div>
          <JobStatusBadge status={jobDto.status as JobStatus} />
        </header>

        {!canReviewOffers ? (
          <p className="client-bookings-banner" role="status">
            Offers are available after admin approval while the project is open
            for bids.
          </p>
        ) : (
          <ClientJobOffers jobId={job.id} />
        )}
      </div>
    </DashboardPageLayout>
  );
}
