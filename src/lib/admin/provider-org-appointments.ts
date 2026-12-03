import "server-only";

import { prisma } from "@/lib/db";
import {
  accessLevelRank,
  canAssignProviderOrgRole,
  getProviderOrgRoleDefinition,
  isElevatedProviderAccess,
  isProviderOrgRole,
  providerOrgRoleLabel,
  providerOrgRoleRank,
  type ProviderOrgAccessLevel,
  type ProviderOrgRole,
} from "@/lib/admin/provider-org-roles";

export type PilotOrgAppointmentDto = {
  id: string;
  role: ProviderOrgRole;
  label: string;
  accessLevel: ProviderOrgAccessLevel;
  unitLabel: string | null;
  note: string | null;
  assignedByUserId: string | null;
  createdAt: string;
};

export function toAppointmentDto(row: {
  id: string;
  role: string;
  accessLevel: string;
  unitLabel: string | null;
  note: string | null;
  assignedByUserId: string | null;
  createdAt: Date;
}): PilotOrgAppointmentDto | null {
  if (!isProviderOrgRole(row.role)) return null;
  return {
    id: row.id,
    role: row.role,
    label: providerOrgRoleLabel(row.role),
    accessLevel: (row.accessLevel as ProviderOrgAccessLevel) || "none",
    unitLabel: row.unitLabel,
    note: row.note,
    assignedByUserId: row.assignedByUserId,
    createdAt: row.createdAt.toISOString(),
  };
}

export function pickPrimaryOrgAppointment(
  appointments: PilotOrgAppointmentDto[],
): PilotOrgAppointmentDto | null {
  if (appointments.length === 0) return null;
  return [...appointments].sort(
    (a, b) => providerOrgRoleRank(b.role) - providerOrgRoleRank(a.role),
  )[0]!;
}

async function syncLoginRoleFromAppointments(
  userId: string,
  appointments: Array<{ accessLevel: string }>,
): Promise<void> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  if (!user || user.role === "super_admin" || user.role === "client") return;

  let best: ProviderOrgAccessLevel = "none";
  for (const row of appointments) {
    const level = row.accessLevel as ProviderOrgAccessLevel;
    if (accessLevelRank(level) > accessLevelRank(best)) best = level;
  }

  const nextRole =
    best === "admin" ? "admin" : best === "moderator" ? "moderator" : "pilot";

  if (user.role !== nextRole) {
    await prisma.user.update({
      where: { id: userId },
      data: { role: nextRole },
    });
  }
}

export async function listPilotOrgAppointments(
  pilotProfileId: string,
): Promise<PilotOrgAppointmentDto[]> {
  const rows = await prisma.pilotOrgAppointment.findMany({
    where: { pilotProfileId },
    orderBy: { createdAt: "asc" },
  });
  return rows
    .map(toAppointmentDto)
    .filter((row): row is PilotOrgAppointmentDto => Boolean(row));
}

export async function assignPilotOrgAppointment(input: {
  pilotProfileId: string;
  role: string;
  unitLabel?: string | null;
  note?: string | null;
  actorUserId: string;
  actorRole: string;
}): Promise<
  | { ok: true; appointment: PilotOrgAppointmentDto }
  | { ok: false; error: string; status: number }
> {
  if (!isProviderOrgRole(input.role)) {
    return { ok: false, error: "Unknown provider role.", status: 400 };
  }
  if (!canAssignProviderOrgRole(input.actorRole, input.role)) {
    return {
      ok: false,
      error: "You are not allowed to assign this role.",
      status: 403,
    };
  }

  const profile = await prisma.pilotProfile.findUnique({
    where: { id: input.pilotProfileId },
    select: { id: true, userId: true },
  });
  if (!profile) {
    return { ok: false, error: "Pilot not found.", status: 404 };
  }

  const def = getProviderOrgRoleDefinition(input.role);
  const unitLabel = input.unitLabel?.trim() || null;
  const note = input.note?.trim() || null;

  const row = await prisma.pilotOrgAppointment.upsert({
    where: {
      pilotProfileId_role: {
        pilotProfileId: profile.id,
        role: input.role,
      },
    },
    create: {
      pilotProfileId: profile.id,
      role: input.role,
      accessLevel: def.accessLevel,
      unitLabel,
      note,
      assignedByUserId: input.actorUserId,
    },
    update: {
      accessLevel: def.accessLevel,
      unitLabel,
      note,
      assignedByUserId: input.actorUserId,
    },
  });

  const all = await prisma.pilotOrgAppointment.findMany({
    where: { pilotProfileId: profile.id },
    select: { accessLevel: true },
  });
  await syncLoginRoleFromAppointments(profile.userId, all);

  // Elevated appointments are platform officers — pull off the public marketplace.
  if (isElevatedProviderAccess(def.accessLevel)) {
    await prisma.pilotProfile.update({
      where: { id: profile.id },
      data: { isPublic: false },
    });
  }

  const dto = toAppointmentDto(row);
  if (!dto) {
    return { ok: false, error: "Could not map appointment.", status: 500 };
  }
  return { ok: true, appointment: dto };
}

export async function revokePilotOrgAppointment(input: {
  appointmentId: string;
  actorRole: string;
}): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  const existing = await prisma.pilotOrgAppointment.findUnique({
    where: { id: input.appointmentId },
    include: { pilotProfile: { select: { userId: true, id: true } } },
  });
  if (!existing) {
    return { ok: false, error: "Appointment not found.", status: 404 };
  }
  if (!isProviderOrgRole(existing.role)) {
    return { ok: false, error: "Unknown provider role.", status: 400 };
  }
  if (!canAssignProviderOrgRole(input.actorRole, existing.role)) {
    return {
      ok: false,
      error: "You are not allowed to revoke this role.",
      status: 403,
    };
  }

  await prisma.pilotOrgAppointment.delete({ where: { id: existing.id } });

  const remaining = await prisma.pilotOrgAppointment.findMany({
    where: { pilotProfileId: existing.pilotProfileId },
    select: { accessLevel: true },
  });
  await syncLoginRoleFromAppointments(existing.pilotProfile.userId, remaining);

  return { ok: true };
}
