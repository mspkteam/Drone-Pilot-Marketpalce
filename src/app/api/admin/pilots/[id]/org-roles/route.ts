import { NextResponse } from "next/server";
import {
  assignPilotOrgAppointment,
  listPilotOrgAppointments,
  revokePilotOrgAppointment,
} from "@/lib/admin/provider-org-appointments";
import { PROVIDER_ORG_ROLE_DEFINITIONS } from "@/lib/admin/provider-org-roles";
import { requireAdminSession } from "@/lib/auth/require-admin";
import { prisma } from "@/lib/db";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id: pilotProfileId } = await context.params;
  const profile = await prisma.pilotProfile.findUnique({
    where: { id: pilotProfileId },
    select: { id: true },
  });
  if (!profile) {
    return NextResponse.json({ error: "Pilot not found." }, { status: 404 });
  }

  const appointments = await listPilotOrgAppointments(profile.id);
  return NextResponse.json({
    appointments,
    roleCatalog: PROVIDER_ORG_ROLE_DEFINITIONS,
  });
}

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id: pilotProfileId } = await context.params;
  let body: {
    role?: string;
    unitLabel?: string;
    groupId?: string;
    squadronId?: string;
    flightId?: string;
    note?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const result = await assignPilotOrgAppointment({
    pilotProfileId,
    role: body.role ?? "",
    unitLabel: body.unitLabel,
    groupId: body.groupId,
    squadronId: body.squadronId,
    flightId: body.flightId,
    note: body.note,
    actorUserId: auth.userId,
    actorRole: auth.role,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({
    appointment: result.appointment,
    message: `${result.appointment.label} assigned.`,
  });
}

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireAdminSession();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  await context.params;
  const url = new URL(request.url);
  const appointmentId = url.searchParams.get("appointmentId")?.trim();
  if (!appointmentId) {
    return NextResponse.json(
      { error: "appointmentId is required." },
      { status: 400 },
    );
  }

  const result = await revokePilotOrgAppointment({
    appointmentId,
    actorRole: auth.role,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ ok: true, message: "Appointment removed." });
}
