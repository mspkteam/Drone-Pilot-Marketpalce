import { Suspense } from "react";
import { auth } from "@/auth";
import { TestInstantDeleteWatcher } from "@/components/account/TestInstantDeleteWatcher";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { OnboardingRedirect } from "@/components/pilot/OnboardingRedirect";
import {
  buildDashboardUser,
  buildPilotRankCard,
} from "@/lib/dashboard/shell-user";
import { getMilestoneShellProps } from "@/lib/milestone-shell-props";
import { getPilotMembershipSummary } from "@/lib/membership/membership";
import { buildPilotNavGroups } from "@/lib/navigation/dashboard-pilot";
import { computeRankProgressPct } from "@/lib/pilot/rank-progress";
import {
  ensurePilotDraftProfile,
  isOnboardingComplete,
} from "@/lib/pilot/profile";
import { parseProfileExtrasJson } from "@/lib/pilot/profile-extras";
import { membershipTierRank } from "@/lib/wings/conditions";
import { isAdminRole, type UserRole } from "@/types/roles";
import { redirectIfTermsAcceptanceRequired } from "@/lib/compliance/require-terms-acceptance";

export default async function PilotDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  const role = (session?.user?.role ?? "guest") as UserRole;
  await redirectIfTermsAcceptanceRequired(session?.user?.id, role);
  let needsOnboarding = false;
  let instructorActive = false;
  let squadronVotingEligible = false;
  let user = buildDashboardUser(session?.user ?? {}, {
    roleSubtitle: "Pilot account",
  });
  let rankCard = buildPilotRankCard({
    displayName: "Pilot",
    tierCode: "A1_STUDENT",
    progressPct: 0,
  });

  let mayUsePilotShell =
    Boolean(session?.user?.id) &&
    (role === "pilot" ||
      (isAdminRole(role) && session?.user?.hasPilotProfile === true));

  if (
    session?.user?.id &&
    isAdminRole(role) &&
    !mayUsePilotShell
  ) {
    const { prisma } = await import("@/lib/db");
    const existing = await prisma.pilotProfile.findUnique({
      where: { userId: session.user.id },
      select: { id: true },
    });
    mayUsePilotShell = Boolean(existing);
  }

  if (session?.user?.id && mayUsePilotShell) {
    // Draft row so Portfolio / Verification work before submit-for-review.
    // Officers switching into pilot mode already have a profile — still safe.
    const profile = await ensurePilotDraftProfile(session.user.id);
    needsOnboarding = !isOnboardingComplete(profile);

    instructorActive = Boolean(profile.instructorAddonActive);
    user = buildDashboardUser(session.user, {
      displayName:
        profile.displayName === "New Pilot"
          ? (session.user.email?.split("@")[0] ?? "Pilot")
          : profile.displayName,
      roleSubtitle: isAdminRole(role) ? "Pilot (officer)" : "Pilot account",
      avatarUrl: parseProfileExtrasJson(profile.profileExtrasJson).avatarUrl,
    });

    const membership = await getPilotMembershipSummary(profile.id);
    squadronVotingEligible =
      membershipTierRank(membership?.tier.code) >= 4;

    rankCard = buildPilotRankCard({
      displayName: user.displayName,
      tierCode: membership?.tier.code ?? "A1_STUDENT",
      progressPct: computeRankProgressPct({
        currentPeriodStart: membership?.currentPeriodStart ?? null,
        currentPeriodEnd: membership?.currentPeriodEnd ?? null,
      }),
    });
  }

  const milestone = getMilestoneShellProps(
    role === "pilot" || mayUsePilotShell ? "pilot" : undefined,
  );

  return (
    <DashboardShell
      homeHref="/dashboard/pilot"
      navGroups={buildPilotNavGroups({
        instructorActive,
        squadronVotingEligible,
        onboardingComplete: true,
      })}
      user={user}
      rankCard={rankCard}
      {...milestone}
    >
      <Suspense fallback={null}>
        <TestInstantDeleteWatcher />
      </Suspense>
      <OnboardingRedirect needsOnboarding={needsOnboarding} />
      {children}
    </DashboardShell>
  );
}
