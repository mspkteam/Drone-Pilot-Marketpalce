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
  groupId: string | null;
  squadronId: string | null;
  flightId: string | null;
  note: string | null;
  assignedByUserId: string | null;
  createdAt: string;
};

export function toAppointmentDto(row: {
  id: string;
  role: string;
  accessLevel: string;
  unitLabel: string | null;
  groupId?: string | null;
  squadronId?: string | null;
  flightId?: string | null;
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
    groupId: row.groupId ?? null,
    squadronId: row.squadronId ?? null,
    flightId: row.flightId ?? null,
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
  groupId?: string | null;
  squadronId?: string | null;
  flightId?: string | null;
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
  const note = input.note?.trim() || null;
  const groupId = input.groupId?.trim() || null;
  const squadronId = input.squadronId?.trim() || null;
  const flightId = input.flightId?.trim() || null;

  let unitLabel = input.unitLabel?.trim() || null;
  if (groupId || squadronId || flightId) {
    const [group, squadron, flight] = await Promise.all([
      groupId
        ? prisma.orgGroup.findUnique({ where: { id: groupId }, select: { name: true } })
        : null,
      squadronId
        ? prisma.orgSquadron.findUnique({
            where: { id: squadronId },
            select: { name: true, groupId: true },
          })
        : null,
      flightId
        ? prisma.orgFlight.findUnique({
            where: { id: flightId },
            select: { name: true, squadronId: true },
          })
        : null,
    ]);
    if (groupId && !group) {
      return { ok: false, error: "Group not found.", status: 400 };
    }
    if (squadronId && !squadron) {
      return { ok: false, error: "Squadron not found.", status: 400 };
    }
    if (flightId && !flight) {
      return { ok: false, error: "Flight not found.", status: 400 };
    }
    if (squadron && groupId && squadron.groupId !== groupId) {
      return { ok: false, error: "Squadron is not in that group.", status: 400 };
    }
    if (flight && squadronId && flight.squadronId !== squadronId) {
      return { ok: false, error: "Flight is not in that squadron.", status: 400 };
    }
    unitLabel = [group?.name, squadron?.name, flight?.name]
      .filter(Boolean)
      .join(" · ");
  }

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
      groupId,
      squadronId,
      flightId,
      note,
      assignedByUserId: input.actorUserId,
    },
    update: {
      accessLevel: def.accessLevel,
      unitLabel,
      groupId,
      squadronId,
      flightId,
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
  // They keep PilotProfile and use the dashboard mode switcher for pilot vs management.
  if (isElevatedProviderAccess(def.accessLevel)) {
    await prisma.pilotProfile.update({
      where: { id: profile.id },
      data: { isPublic: false },
    });

    // Ensure a permission record exists so Super Admin limits persist immediately.
    const existingPerm = await prisma.moderatorPermissionRecord.findUnique({
      where: { userId: profile.userId },
      select: { id: true },
    });
    if (!existingPerm) {
      const { buildPresetPermissions } = await import(
        "@/lib/auth/moderator-permissions"
      );
      await prisma.moderatorPermissionRecord.create({
        data: {
          userId: profile.userId,
          preset: "full",
          permissionsJson: JSON.stringify(buildPresetPermissions("full")),
          updatedByUserId: input.actorUserId,
        },
      });
    }
  }

  const dto = toAppointmentDto(row);
  if (!dto) {
    return { ok: false, error: "Could not map appointment.", status: 500 };
  }

  if (isElevatedProviderAccess(def.accessLevel)) {
    const unitNote = dto.unitLabel ? ` (${dto.unitLabel})` : "";
    const accessLabel =
      def.accessLevel === "admin" ? "Admin" : "Moderator";
    const { notifyAsync, sendNotification } = await import(
      "@/lib/notifications/notify"
    );
    notifyAsync(async () => {
      await sendNotification({
        userId: profile.userId,
        type: "welcome",
        title: "Promoted to Management",
        body: `You were appointed ${dto.label}${unitNote}. Your account now has ${accessLabel} management access — use the Pilot / Management switcher in the dashboard.`,
        payload: {
          orgAppointment: true,
          appointmentId: dto.id,
          accessLevel: def.accessLevel,
          pilotProfileId: profile.id,
        },
        forceEmail: true,
      });
    });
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
