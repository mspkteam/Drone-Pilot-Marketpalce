/**
 * Personnel Directory labels — Roles vs Grades.
 *
 * **Role** (this column): Pilot | Instructor | org officer (Commander/XO/Staff) | Client
 * **Grade** (separate): A-1…A-10 membership rank — pilots only, never a Role.
 *
 * Auth login roles stay separate: pilot | client | moderator | admin | super_admin.
 */

import {
  providerOrgRoleLabel,
  type ProviderOrgRole,
} from "@/lib/admin/provider-org-roles";

export const PERSONNEL_DISPLAY_ROLE_LABELS = {
  pilot: "Pilot",
  elitePilot: "Elite Pilot",
  /** Active instructor add-on — product role, not an org appointment. */
  instructor: "Instructor",
  client: "Client",
  enterpriseClient: "Enterprise Client",
} as const;

export type PersonnelDisplayRoleLabel =
  (typeof PERSONNEL_DISPLAY_ROLE_LABELS)[keyof typeof PERSONNEL_DISPLAY_ROLE_LABELS];

/** Grades that use the Elite Pilot *filter* bucket (not the Role label). */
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
}): { label: string; filter: string; gradeLabel: string | null } {
  const labels = PERSONNEL_DISPLAY_ROLE_LABELS;
  const planName = input.planName?.trim() || null;
  const gradeLabel = planName;

  if (input.orgRole) {
    const orgLabel = providerOrgRoleLabel(input.orgRole);
    const unit = input.orgRoleUnitLabel?.trim();
    return {
      label: unit ? `${orgLabel} · ${unit}` : orgLabel,
      filter: orgLabel,
      // Platform officers are not graded in the Role sense.
      gradeLabel: null,
    };
  }

  if (input.instructorAddonActive) {
    return {
      label: labels.instructor,
      filter: labels.instructor,
      gradeLabel,
    };
  }

  if (input.tierCode && PERSONNEL_ELITE_TIER_CODES.has(input.tierCode)) {
    return {
      label: labels.pilot,
      filter: labels.elitePilot,
      gradeLabel: gradeLabel || labels.elitePilot,
    };
  }

  return {
    label: labels.pilot,
    filter: labels.pilot,
    gradeLabel,
  };
}

export function mapPersonnelClientRoleLabel(hasCompanyName: boolean): {
  label: string;
  filter: string;
  gradeLabel: string | null;
} {
  const labels = PERSONNEL_DISPLAY_ROLE_LABELS;
  if (hasCompanyName) {
    return {
      label: labels.enterpriseClient,
      filter: labels.enterpriseClient,
      gradeLabel: null,
    };
  }
  return {
    label: labels.client,
    filter: labels.client,
    gradeLabel: null,
  };
}
