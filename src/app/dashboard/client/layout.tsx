import { Suspense } from "react";
import { auth } from "@/auth";
import { TestInstantDeleteWatcher } from "@/components/account/TestInstantDeleteWatcher";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { OnboardingRedirect } from "@/components/client/OnboardingRedirect";
import {
  getClientProfileByUserId,
  isOnboardingComplete,
} from "@/lib/client/profile";
import { buildClientShellUser } from "@/lib/dashboard/shell-user";
import { getMilestoneShellProps } from "@/lib/milestone-shell-props";
import { clientNavGroups } from "@/lib/navigation/dashboard-client";
import { redirectIfTermsAcceptanceRequired } from "@/lib/compliance/require-terms-acceptance";

export default async function ClientDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  await redirectIfTermsAcceptanceRequired(
    session?.user?.id,
    session?.user?.role,
  );
  let needsOnboarding = false;
  let user = buildClientShellUser(session?.user ?? {}, null);

  if (session?.user?.id && session.user.role === "client") {
    const profile = await getClientProfileByUserId(session.user.id);
    needsOnboarding = !isOnboardingComplete(profile);
    user = buildClientShellUser(session.user, profile);
  }

  const milestone = getMilestoneShellProps(
    session?.user?.role === "client" ? "client" : undefined,
  );

  return (
    <DashboardShell
      homeHref="/dashboard/client"
      navGroups={clientNavGroups}
      user={user}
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
