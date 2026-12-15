import { prisma } from "@/lib/db";
import {
  mergeClientProfilePreferences,
  serializeClientProfilePreferences,
  type ClientPreferredContact,
} from "@/lib/client/preferences";
import {
  parseBillingAddress,
  serializeBillingAddress,
} from "@/lib/client/profile";
import { sendNotification } from "@/lib/notifications/notify";
import type { AdminUserEditDto } from "@/types/admin-user-edit";
import { USER_ACCOUNT_STATUSES } from "@/types/admin-user-edit";
import { displayMemberNumber } from "@/lib/members/member-number";
import type { UserRole } from "@/types/roles";
import { PILOT_PROFILE_STATUSES } from "@/types/pilot";
import { CLIENT_PROFILE_STATUSES } from "@/types/client";

/** Admin forms show a single-line address; DB stores JSON. */
export function formatBillingAddressForAdmin(
  raw: string | null | undefined,
): string | null {
  if (!raw?.trim()) return null;
  const parsed = parseBillingAddress(raw);
  if (!parsed) return raw.trim();
  const line = [
    parsed.line1,
    parsed.city,
    parsed.region,
    parsed.postalCode,
    parsed.country,
  ]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(", ");
  return line || raw.trim();
}

function billingAddressInputToStorage(
  input: string | null | undefined,
): string | null {
  if (input == null) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;
  const asJson = parseBillingAddress(trimmed);
  if (asJson) return serializeBillingAddress(asJson);
  return serializeBillingAddress({ line1: trimmed });
}

export type { AdminUserEditDto } from "@/types/admin-user-edit";
export { USER_ACCOUNT_STATUSES } from "@/types/admin-user-edit";

/**
 * Client accounts may exist before onboarding creates a ClientProfile.
 * Admin member views always need a profile row so every client gets the
 * same full profile UI (not a bare "no profile yet" page).
 */
export async function ensureClientProfileForUser(
  userId: string,
): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      role: true,
      clientProfile: { select: { id: true } },
    },
  });
  if (!user || user.role !== "client" || user.clientProfile) {
    return false;
  }

  const contactName =
    user.email.split("@")[0]?.trim() || "Client";

  await prisma.clientProfile.create({
    data: {
      userId: user.id,
      contactName,
      status: "draft",
    },
  });
  return true;
}

export async function getUserForAdminEdit(
  userId: string,
): Promise<AdminUserEditDto | null> {
  await ensureClientProfileForUser(userId);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      pilotProfile: {
        select: {
          id: true,
          displayName: true,
          licenseNumber: true,
          licenseCountry: true,
          status: true,
          isPublic: true,
          isFoundingPilot: true,
          bio: true,
          locationCity: true,
          locationRegion: true,
          locationCountry: true,
          serviceRadiusKm: true,
          hourlyRateMin: true,
          hourlyRateMax: true,
        },
      },
      clientProfile: {
        select: {
          id: true,
          contactName: true,
          companyName: true,
          phone: true,
          billingAddress: true,
          status: true,
        },
      },
    },
  });
  if (!user) return null;

  return {
    id: user.id,
    email: user.email,
    role: user.role as UserRole,
    status: user.status,
    memberNumber: displayMemberNumber(user.memberNumber),
    moderationNote: user.moderationNote ?? null,
    createdAt: user.createdAt.toISOString(),
    pilot: user.pilotProfile
      ? {
          id: user.pilotProfile.id,
          displayName: user.pilotProfile.displayName,
          licenseNumber: user.pilotProfile.licenseNumber,
          licenseCountry: user.pilotProfile.licenseCountry,
          status: user.pilotProfile.status,
          isPublic: user.pilotProfile.isPublic,
          isFoundingPilot: user.pilotProfile.isFoundingPilot,
          bio: user.pilotProfile.bio,
          locationCity: user.pilotProfile.locationCity,
          locationRegion: user.pilotProfile.locationRegion,
          locationCountry: user.pilotProfile.locationCountry,
          serviceRadiusKm: user.pilotProfile.serviceRadiusKm,
          hourlyRateMin: user.pilotProfile.hourlyRateMin,
          hourlyRateMax: user.pilotProfile.hourlyRateMax,
        }
      : null,
    client: user.clientProfile
      ? {
          id: user.clientProfile.id,
          contactName: user.clientProfile.contactName,
          companyName: user.clientProfile.companyName,
          phone: user.clientProfile.phone,
          billingAddress: formatBillingAddressForAdmin(
            user.clientProfile.billingAddress,
          ),
          status: user.clientProfile.status,
        }
      : null,
  };
}

export type AdminUserUpdateInput = {
  email?: string;
  status?: string;
  moderationNote?: string | null;
  pilot?: {
    displayName?: string;
    licenseNumber?: string;
    licenseCountry?: string | null;
    status?: string;
    isPublic?: boolean;
    isFoundingPilot?: boolean;
    bio?: string | null;
    locationCity?: string | null;
    locationRegion?: string | null;
    locationCountry?: string | null;
    serviceRadiusKm?: number | null;
    hourlyRateMin?: number | null;
    hourlyRateMax?: number | null;
  };
  client?: {
    contactName?: string;
    companyName?: string | null;
    phone?: string | null;
    billingAddress?: string | null;
    status?: string;
    preferences?: {
      roleTitle?: string;
      preferredContact?: string;
      typicalProjectArea?: string;
      defaultBudgetRange?: string;
      approvalContact?: string;
      billingEmail?: string;
      projectTypes?: string[];
    };
  };
};

export async function updateUserByAdmin(
  userId: string,
  input: AdminUserUpdateInput,
): Promise<
  | { ok: true; user: AdminUserEditDto }
  | { ok: false; error: string; status: 400 | 404 | 409 }
> {
  await ensureClientProfileForUser(userId);

  const existing = await prisma.user.findUnique({
    where: { id: userId },
    include: { pilotProfile: true, clientProfile: true },
  });
  if (!existing) {
    return { ok: false, error: "User not found.", status: 404 };
  }

  if (input.email !== undefined) {
    const email = input.email.trim().toLowerCase();
    if (!email || !email.includes("@")) {
      return { ok: false, error: "Valid email is required.", status: 400 };
    }
    const clash = await prisma.user.findFirst({
      where: { email, NOT: { id: userId } },
      select: { id: true },
    });
    if (clash) {
      return { ok: false, error: "Email already in use.", status: 409 };
    }
  }

  if (
    input.status !== undefined &&
    !(USER_ACCOUNT_STATUSES as readonly string[]).includes(input.status)
  ) {
    return { ok: false, error: "Invalid account status.", status: 400 };
  }

  if (input.pilot && existing.pilotProfile) {
    if (
      input.pilot.status !== undefined &&
      !(PILOT_PROFILE_STATUSES as readonly string[]).includes(input.pilot.status)
    ) {
      return { ok: false, error: "Invalid pilot profile status.", status: 400 };
    }
    if (input.pilot.displayName !== undefined && !input.pilot.displayName.trim()) {
      return { ok: false, error: "Display name is required.", status: 400 };
    }
    if (
      input.pilot.licenseNumber !== undefined &&
      !input.pilot.licenseNumber.trim()
    ) {
      return { ok: false, error: "License number is required.", status: 400 };
    }
    if (
      input.pilot.serviceRadiusKm !== undefined &&
      input.pilot.serviceRadiusKm !== null &&
      (input.pilot.serviceRadiusKm < 0 || !Number.isInteger(input.pilot.serviceRadiusKm))
    ) {
      return { ok: false, error: "Service radius must be a whole number ≥ 0.", status: 400 };
    }
    for (const key of ["hourlyRateMin", "hourlyRateMax"] as const) {
      const value = input.pilot[key];
      if (value !== undefined && value !== null && value < 0) {
        return { ok: false, error: "Hourly rates cannot be negative.", status: 400 };
      }
    }
  }

  if (input.client && existing.clientProfile) {
    if (
      input.client.status !== undefined &&
      !(CLIENT_PROFILE_STATUSES as readonly string[]).includes(input.client.status)
    ) {
      return { ok: false, error: "Invalid client profile status.", status: 400 };
    }
    if (
      input.client.contactName !== undefined &&
      !input.client.contactName.trim()
    ) {
      return { ok: false, error: "Contact name is required.", status: 400 };
    }
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: {
        ...(input.email !== undefined
          ? { email: input.email.trim().toLowerCase() }
          : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.moderationNote !== undefined
          ? { moderationNote: input.moderationNote?.trim() || null }
          : {}),
      },
    });

    if (input.pilot && existing.pilotProfile) {
      const pilotStatus = input.pilot.status;
      const forcePrivate =
        pilotStatus === "pending_review" ||
        pilotStatus === "suspended" ||
        pilotStatus === "rejected";
      await tx.pilotProfile.update({
        where: { id: existing.pilotProfile.id },
        data: {
          ...(input.pilot.displayName !== undefined
            ? { displayName: input.pilot.displayName.trim() }
            : {}),
          ...(input.pilot.licenseNumber !== undefined
            ? { licenseNumber: input.pilot.licenseNumber.trim() }
            : {}),
          ...(input.pilot.licenseCountry !== undefined
            ? { licenseCountry: input.pilot.licenseCountry?.trim() || null }
            : {}),
          ...(input.pilot.status !== undefined
            ? { status: input.pilot.status }
            : {}),
          ...(input.pilot.isPublic !== undefined || forcePrivate
            ? {
                isPublic: forcePrivate
                  ? false
                  : (input.pilot.isPublic ?? existing.pilotProfile.isPublic),
              }
            : {}),
          ...(input.pilot.isFoundingPilot !== undefined
            ? { isFoundingPilot: input.pilot.isFoundingPilot }
            : {}),
          ...(input.pilot.bio !== undefined
            ? { bio: input.pilot.bio?.trim() || null }
            : {}),
          ...(input.pilot.locationCity !== undefined
            ? { locationCity: input.pilot.locationCity?.trim() || null }
            : {}),
          ...(input.pilot.locationRegion !== undefined
            ? { locationRegion: input.pilot.locationRegion?.trim() || null }
            : {}),
          ...(input.pilot.locationCountry !== undefined
            ? { locationCountry: input.pilot.locationCountry?.trim() || null }
            : {}),
          ...(input.pilot.serviceRadiusKm !== undefined
            ? { serviceRadiusKm: input.pilot.serviceRadiusKm }
            : {}),
          ...(input.pilot.hourlyRateMin !== undefined
            ? { hourlyRateMin: input.pilot.hourlyRateMin }
            : {}),
          ...(input.pilot.hourlyRateMax !== undefined
            ? { hourlyRateMax: input.pilot.hourlyRateMax }
            : {}),
        },
      });
    }

    if (input.client && existing.clientProfile) {
      const nextPreferences =
        input.client.preferences !== undefined
          ? serializeClientProfilePreferences(
              mergeClientProfilePreferences(
                existing.clientProfile.preferencesJson,
                {
                  ...input.client.preferences,
                  preferredContact: input.client.preferences
                    .preferredContact as ClientPreferredContact | undefined,
                },
              ),
            )
          : undefined;

      await tx.clientProfile.update({
        where: { id: existing.clientProfile.id },
        data: {
          ...(input.client.contactName !== undefined
            ? { contactName: input.client.contactName.trim() }
            : {}),
          ...(input.client.companyName !== undefined
            ? { companyName: input.client.companyName?.trim() || null }
            : {}),
          ...(input.client.phone !== undefined
            ? { phone: input.client.phone?.trim() || null }
            : {}),
          ...(input.client.billingAddress !== undefined
            ? {
                billingAddress: billingAddressInputToStorage(
                  input.client.billingAddress,
                ),
              }
            : {}),
          ...(input.client.status !== undefined
            ? { status: input.client.status }
            : {}),
          ...(nextPreferences !== undefined
            ? { preferencesJson: nextPreferences }
            : {}),
        },
      });
    }
  });

  const previousClientStatus = existing.clientProfile?.status ?? null;
  const nextClientStatus = input.client?.status;
  const clientWasApproved =
    Boolean(existing.clientProfile) &&
    nextClientStatus === "active" &&
    previousClientStatus != null &&
    previousClientStatus !== "active";

  const updated = await getUserForAdminEdit(userId);
  if (!updated) {
    return { ok: false, error: "User not found after update.", status: 404 };
  }

  if (clientWasApproved) {
    const contactName =
      updated.client?.contactName?.trim() ||
      existing.clientProfile?.contactName ||
      "Client";
    await sendNotification({
      userId,
      type: "welcome",
      title: "Client profile approved",
      body: `Your client profile (${contactName}) is approved. You can post projects and hire pilots.`,
      payload: { clientProfileId: existing.clientProfile?.id },
      forceEmail: true,
    });
  }

  return { ok: true, user: updated };
}
