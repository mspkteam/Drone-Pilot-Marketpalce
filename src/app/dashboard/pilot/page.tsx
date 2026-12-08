import { requirePilotPage } from "@/lib/auth/require-pilot-page";
import { PilotDashboardOverview } from "@/components/dashboard/pilot/PilotDashboardOverview";
import { DashboardPageLayout, DashboardStatusBanner } from "@/components/dashboard";
import { getPilotDashboardPageData } from "@/lib/pilot/dashboard-page-data";
import {
  getPilotProfileByUserId,
  isOnboardingComplete,
} from "@/lib/pilot/profile";
import { getProfileStatusLabel } from "@/lib/pilot/status";
import type { PilotProfileStatus } from "@/types/pilot";
import { isAdminRole, type UserRole } from "@/types/roles";
import "@/styles/pilot-dashboard.css";

export const metadata = { title: "Pilot Dashboard" };

type PageProps = {
  searchParams: Promise<{ onboarding?: string }>;
};

function profileApprovalHint(status: PilotProfileStatus): string {
  switch (status) {
    case "pending_review":
      return "Your profile is in the admin queue. Once approved, you can enroll in a membership tier and browse jobs.";
    case "rejected":
      return "Update your profile and complete onboarding again, then wait for admin approval.";
    case "suspended":
      return "Contact support — your account is suspended from marketplace activity.";
    case "draft":
      return "Finish onboarding and submit your profile for admin review.";
    default:
      return "An admin must approve your pilot profile before you can use Find Jobs and bidding.";
  }
}

export default async function PilotDashboardPage({ searchParams }: PageProps) {
  const { session } = await requirePilotPage();
  const role = session.user.role as UserRole;
  const officerPilot = isAdminRole(role);

  const params = await searchParams;
  const profile = await getPilotProfileByUserId(session.user.id);
  const onboardingComplete = isOnboardingComplete(profile);
  const justCompleted = params.onboarding === "complete";
  const editHref = onboardingComplete
    ? "/dashboard/pilot/settings"
    : "/dashboard/pilot/profile";

  if (!profile) {
    return (
      <DashboardPageLayout className="pilot-dashboard-shell">
        <DashboardStatusBanner>
          Complete your pilot profile to unlock jobs, proposals, and the rest of
          your dashboard. Open{" "}
          <a href="/dashboard/pilot/profile" className="pilot-dashboard-onboarding-link">
            Profile
          </a>{" "}
          to continue — this message stays until setup is finished.
        </DashboardStatusBanner>
        <a href="/dashboard/pilot/profile" className="pilot-dashboard-edit-profile-sticky">
          Edit Profile
        </a>
      </DashboardPageLayout>
    );
  }

  const status = profile.status as PilotProfileStatus;
  const approved = status === "approved";

  const pageData = await getPilotDashboardPageData(
    profile.id,
    session.user.id,
    profile,
    approved,
  );

  return (
    <DashboardPageLayout className="pilot-dashboard-shell">
      {officerPilot ? (
        <DashboardStatusBanner variant="muted">
          You are in <strong>Pilot</strong> mode on your officer account. Use the
          top-bar toggle to return to <strong>Management</strong> anytime — no
          need to sign out.
        </DashboardStatusBanner>
      ) : null}

      {!onboardingComplete ? (
        <DashboardStatusBanner>
          Complete your pilot profile to unlock jobs, proposals, and the rest of
          your dashboard. Open{" "}
          <a href="/dashboard/pilot/profile" className="pilot-dashboard-onboarding-link">
            Profile
          </a>{" "}
          to continue — this message stays until your profile is submitted.
        </DashboardStatusBanner>
      ) : justCompleted ? (
        <DashboardStatusBanner>
          Profile submitted. Status:{" "}
          <strong>{getProfileStatusLabel(status)}</strong>. You will be able to
          browse jobs after an admin approves your profile and you enroll in a
          membership tier.
        </DashboardStatusBanner>
      ) : null}

      {onboardingComplete && !approved ? (
        <DashboardStatusBanner variant="muted">
          {profileApprovalHint(status)}
        </DashboardStatusBanner>
      ) : null}

      <PilotDashboardOverview data={pageData} />
      <a href={editHref} className="pilot-dashboard-edit-profile-sticky">
        Edit Profile
      </a>
    </DashboardPageLayout>
  );
}
