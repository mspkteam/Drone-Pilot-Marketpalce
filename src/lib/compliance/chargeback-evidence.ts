import { prisma } from "@/lib/db";
import { TERMS_VERSION } from "@/lib/marketing/terms-content";

export const CHARGEBACK_EVENT_TYPES = [
  "terms_accepted",
  "login",
  "membership_purchased",
  "membership_activated",
  "membership_upgraded",
  "membership_cancelled",
  "membership_renewed",
  "membership_activity",
  "certificate_issued",
  "document_distributed",
] as const;

export type ChargebackEventType = (typeof CHARGEBACK_EVENT_TYPES)[number];

export type ChargebackEvidenceInput = {
  userId?: string | null;
  email: string;
  eventType: ChargebackEventType;
  ipAddress?: string | null;
  termsVersion?: string | null;
  metadata?: Record<string, unknown>;
  occurredAt?: Date;
};

function clipIp(ip: string | null | undefined): string | null {
  const value = ip?.trim();
  if (!value) return null;
  return value.slice(0, 128);
}

/** Append-only evidence write. Failures are logged and never block the caller. */
export async function recordChargebackEvidence(
  input: ChargebackEvidenceInput,
): Promise<void> {
  const email = input.email.trim().toLowerCase();
  if (!email) return;

  try {
    await prisma.chargebackEvidenceEvent.create({
      data: {
        userId: input.userId ?? null,
        emailSnapshot: email,
        eventType: input.eventType,
        occurredAt: input.occurredAt ?? new Date(),
        ipAddress: clipIp(input.ipAddress),
        termsVersion: input.termsVersion ?? null,
        metadataJson: JSON.stringify(input.metadata ?? {}),
      },
    });
  } catch (error) {
    console.error("[chargeback-evidence] record failed:", error);
  }
}

export async function recordChargebackEvidenceOrThrow(
  input: ChargebackEvidenceInput,
): Promise<void> {
  const email = input.email.trim().toLowerCase();
  if (!email) {
    throw new Error("Evidence email is required.");
  }

  await prisma.chargebackEvidenceEvent.create({
    data: {
      userId: input.userId ?? null,
      emailSnapshot: email,
      eventType: input.eventType,
      occurredAt: input.occurredAt ?? new Date(),
      ipAddress: clipIp(input.ipAddress),
      termsVersion: input.termsVersion ?? null,
      metadataJson: JSON.stringify(input.metadata ?? {}),
    },
  });
}

export function userHasAcceptedCurrentTerms(user: {
  termsAcceptedAt: Date | null;
  termsVersion: string | null;
}): boolean {
  return Boolean(user.termsAcceptedAt) && user.termsVersion === TERMS_VERSION;
}

export async function recordTermsAcceptance(input: {
  userId: string;
  email: string;
  ipAddress?: string | null;
  method: "register_checkbox" | "reaccept_checkbox";
}): Promise<{ acceptedAt: Date; termsVersion: string; ipAddress: string | null }> {
  const acceptedAt = new Date();
  const ipAddress = clipIp(input.ipAddress);

  await prisma.user.update({
    where: { id: input.userId },
    data: {
      termsAcceptedAt: acceptedAt,
      termsVersion: TERMS_VERSION,
      termsAcceptedIp: ipAddress,
    },
  });

  await recordChargebackEvidenceOrThrow({
    userId: input.userId,
    email: input.email,
    eventType: "terms_accepted",
    ipAddress,
    termsVersion: TERMS_VERSION,
    occurredAt: acceptedAt,
    metadata: {
      method: input.method,
      checkbox: true,
      termsLastUpdated: TERMS_VERSION,
    },
  });

  return { acceptedAt, termsVersion: TERMS_VERSION, ipAddress };
}

export async function recordLoginEvidence(input: {
  userId: string;
  email: string;
  ipAddress?: string | null;
}): Promise<void> {
  await recordChargebackEvidence({
    userId: input.userId,
    email: input.email,
    eventType: "login",
    ipAddress: input.ipAddress,
  });
}

export async function recordMembershipEvidenceForPilot(input: {
  pilotProfileId: string;
  eventType: Extract<
    ChargebackEventType,
    | "membership_purchased"
    | "membership_activated"
    | "membership_upgraded"
    | "membership_cancelled"
    | "membership_renewed"
    | "membership_activity"
  >;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    const profile = await prisma.pilotProfile.findUnique({
      where: { id: input.pilotProfileId },
      select: { userId: true, user: { select: { email: true } } },
    });
    if (!profile) return;
    await recordChargebackEvidence({
      userId: profile.userId,
      email: profile.user.email,
      eventType: input.eventType,
      metadata: {
        pilotProfileId: input.pilotProfileId,
        ...input.metadata,
      },
    });
  } catch (error) {
    console.error("[chargeback-evidence] membership record failed:", error);
  }
}

export async function listChargebackEvidenceForUser(userId: string) {
  return prisma.chargebackEvidenceEvent.findMany({
    where: { userId },
    orderBy: { occurredAt: "desc" },
    take: 100,
    select: {
      id: true,
      eventType: true,
      occurredAt: true,
      ipAddress: true,
      termsVersion: true,
      metadataJson: true,
    },
  });
}
