/**
 * Provider-side organizational roles (RAS Full Record v6 §5).
 * These are real appointments — not display-only labels.
 */

export const PROVIDER_ORG_ROLES = [
  "flight_commander",
  "flight_xo",
  "squadron_commander",
  "squadron_xo",
  "group_commander",
  "group_xo",
  "flight_staff_officer",
  "squadron_staff_officer",
  "group_staff_officer",
  "wing_staff_officer",
  "headquarters_staff_officer",
] as const;

export type ProviderOrgRole = (typeof PROVIDER_ORG_ROLES)[number];

/** Login elevation implied by the appointment (never super_admin). */
export type ProviderOrgAccessLevel = "none" | "moderator" | "admin";

export type ProviderOrgRoleDefinition = {
  role: ProviderOrgRole;
  label: string;
  /** Who may assign this role. */
  assignableBy: "super_admin" | "admin_or_super_admin";
  accessLevel: ProviderOrgAccessLevel;
  notes: string;
};

export const PROVIDER_ORG_ROLE_DEFINITIONS: readonly ProviderOrgRoleDefinition[] =
  [
    {
      role: "flight_commander",
      label: "Flight Commander",
      assignableBy: "super_admin",
      accessLevel: "moderator",
      notes: "Appointed manually. Moderator access.",
    },
    {
      role: "flight_xo",
      label: "Flight XO",
      assignableBy: "admin_or_super_admin",
      accessLevel: "none",
      notes: "Backup for Flight Commander in their city.",
    },
    {
      role: "squadron_commander",
      label: "Squadron Commander",
      assignableBy: "super_admin",
      accessLevel: "admin",
      notes: "Voting required. Admin access.",
    },
    {
      role: "squadron_xo",
      label: "Squadron XO",
      assignableBy: "admin_or_super_admin",
      accessLevel: "moderator",
      notes: "Backup for Squadron Commander.",
    },
    {
      role: "group_commander",
      label: "Group Commander",
      assignableBy: "super_admin",
      accessLevel: "admin",
      notes: "Admin access.",
    },
    {
      role: "group_xo",
      label: "Group XO",
      assignableBy: "admin_or_super_admin",
      accessLevel: "admin",
      notes: "Admin access.",
    },
    {
      role: "flight_staff_officer",
      label: "Flight Staff Officer",
      assignableBy: "admin_or_super_admin",
      accessLevel: "none",
      notes: "No moderator or admin access.",
    },
    {
      role: "squadron_staff_officer",
      label: "Squadron Staff Officer",
      assignableBy: "admin_or_super_admin",
      accessLevel: "moderator",
      notes: "Moderator access.",
    },
    {
      role: "group_staff_officer",
      label: "Group Staff Officer",
      assignableBy: "admin_or_super_admin",
      accessLevel: "moderator",
      notes: "Moderator access.",
    },
    {
      role: "wing_staff_officer",
      label: "Wing Staff Officer",
      assignableBy: "super_admin",
      accessLevel: "moderator",
      notes: "Moderator access.",
    },
    {
      role: "headquarters_staff_officer",
      label: "Headquarters Staff Officer",
      assignableBy: "super_admin",
      accessLevel: "admin",
      notes: "Admin access.",
    },
  ] as const;

const BY_ROLE = new Map(
  PROVIDER_ORG_ROLE_DEFINITIONS.map((entry) => [entry.role, entry]),
);

export function isProviderOrgRole(value: string): value is ProviderOrgRole {
  return PROVIDER_ORG_ROLES.includes(value as ProviderOrgRole);
}

export function getProviderOrgRoleDefinition(
  role: ProviderOrgRole,
): ProviderOrgRoleDefinition {
  return BY_ROLE.get(role)!;
}

export function providerOrgRoleLabel(role: ProviderOrgRole): string {
  return getProviderOrgRoleDefinition(role).label;
}

/** Higher number = show first in Role column when multiple appointments exist. */
export function providerOrgRoleRank(role: ProviderOrgRole): number {
  const order: ProviderOrgRole[] = [
    "group_commander",
    "group_xo",
    "squadron_commander",
    "squadron_xo",
    "flight_commander",
    "flight_xo",
    "headquarters_staff_officer",
    "wing_staff_officer",
    "group_staff_officer",
    "squadron_staff_officer",
    "flight_staff_officer",
  ];
  const index = order.indexOf(role);
  return index === -1 ? 0 : order.length - index;
}

export function accessLevelRank(level: ProviderOrgAccessLevel): number {
  if (level === "admin") return 2;
  if (level === "moderator") return 1;
  return 0;
}

export function canAssignProviderOrgRole(
  actorRole: string,
  role: ProviderOrgRole,
): boolean {
  const def = getProviderOrgRoleDefinition(role);
  if (actorRole === "super_admin") return true;
  if (actorRole === "admin") {
    return def.assignableBy === "admin_or_super_admin";
  }
  return false;
}
