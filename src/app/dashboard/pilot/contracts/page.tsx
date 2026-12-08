import { requirePilotPage } from "@/lib/auth/require-pilot-page";
import { PilotActiveContracts } from "@/components/dashboard/pilot/active-contracts/PilotActiveContracts";
import { DashboardPageLayout, DashboardStatusBanner } from "@/components/dashboard";
import { getPilotProfileByUserId } from "@/lib/pilot/profile";
import { getProfileStatusLabel } from "@/lib/pilot/status";
import type { PilotProfileStatus } from "@/types/pilot";
import "@/styles/pilot-active-contracts.css";

export const metadata = { title: "Active Contracts" };

export default async function PilotContractsPage() {
  const { session } = await requirePilotPage();

  const profile = await getPilotProfileByUserId(session.user.id);


  const approved = profile?.status === "approved";

  return (
    <DashboardPageLayout className="pilot-contracts-shell">
      {!approved ? (
        <DashboardStatusBanner variant="muted">
          Profile status:{" "}
          <strong>
            {getProfileStatusLabel(
              (profile?.status ?? "draft") as PilotProfileStatus,
            )}
          </strong>
          . Active contracts appear here after a client accepts your proposal.
        </DashboardStatusBanner>
      ) : null}

      {approved ? <PilotActiveContracts /> : null}
    </DashboardPageLayout>
  );
}
