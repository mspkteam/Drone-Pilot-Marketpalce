/**
 * Personnel Directory "Role" column.
 *
 * Priority for pilots:
 * 1) Real org appointment (Flight/Squadron/Group Commander, XO, Staff Officer)
 * 2) Instructor (purchased add-on) — never labeled "Squadron Lead"
 * 3) Membership grade title / Pilot
 *
 * Auth login roles remain separate: pilot | client | moderator | admin | super_admin.
 */

import {
  providerOrgRoleLabel,
  type ProviderOrgRole,
} from "@/lib/admin/provider-org-roles";

export const PERSONNEL_DISPLAY_ROLE_LABELS = {
  pilot: "Pilot",
  elitePilot: "Elite Pilot",
  /** Active instructor add-on — real product role, not an org appointment. */
  instructor: "Instructor",
  client: "Client",
  enterpriseClient: "Enterprise Client",
} as const;

export type PersonnelDisplayRoleLabel =
  (typeof PERSONNEL_DISPLAY_ROLE_LABELS)[keyof typeof PERSONNEL_DISPLAY_ROLE_LABELS];

/** Grades shown as Elite Pilot filter bucket. */
export const PERSONNEL_ELITE_TIER_CODES = new Set([
  "A5_FIRST_OFFICER",
  "A6_CAPTAIN",
  "A7_SENIOR_CAPTAIN",
  "A8_MASTER_CAPTAIN",
  "A9_FLEET_CAPTAIN",
  "A10_COMMODORE",
]);

export function mapPersonnelPilotRoleLabel(input: {
  tierCode: string | null | undefined;
  /** Active membership plan display name (e.g. "A-4 Senior Flight Officer"). */
  planName?: string | null;
  instructorAddonActive?: boolean;
  /** Highest-priority real org appointment, if any. */
  orgRole?: ProviderOrgRole | null;
  orgRoleUnitLabel?: string | null;
}): { label: string; filter: string } {
  const labels = PERSONNEL_DISPLAY_ROLE_LABELS;
  const planName = input.planName?.trim();

  if (input.orgRole) {
    const orgLabel = providerOrgRoleLabel(input.orgRole);
    const unit = input.orgRoleUnitLabel?.trim();
    return {
      label: unit ? `${orgLabel} · ${unit}` : orgLabel,
      filter: orgLabel,
    };
  }

  if (input.instructorAddonActive) {
    return {
      label: planName ? `${labels.instructor} · ${planName}` : labels.instructor,
      filter: labels.instructor,
    };
  }

  if (input.tierCode && PERSONNEL_ELITE_TIER_CODES.has(input.tierCode)) {
    return {
      label: planName || labels.elitePilot,
      filter: labels.elitePilot,
    };
  }

  if (planName) {
    return { label: planName, filter: labels.pilot };
  }

  return { label: labels.pilot, filter: labels.pilot };
}

export function mapPersonnelClientRoleLabel(hasCompanyName: boolean): {
  label: string;
  filter: string;
} {
  const labels = PERSONNEL_DISPLAY_ROLE_LABELS;
  if (hasCompanyName) {
    return { label: labels.enterpriseClient, filter: labels.enterpriseClient };
  }
  return { label: labels.client, filter: labels.client };
}
