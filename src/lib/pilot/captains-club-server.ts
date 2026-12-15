import "server-only";

import { prisma } from "@/lib/db";
import { CAPTAINS_CLUB_ROUTES } from "@/lib/marketing/captains-club-content";
import { displayMemberNumber } from "@/lib/members/member-number";
import {
  CAPTAINS_CLUB_TIER_CODES,
} from "@/lib/membership/tiers";
import { TIER_CODE_TO_PRICING_PLAN_CODE } from "@/lib/membership/pricing-tier-codes";
import {
  buildCaptainClubStats,
  isCaptainsClubTierCode,
  regionGroupForCountry,
  regionOptionsFromCaptains,
  shouldIncludeInCaptainsClubDirectory,
  sortCaptainsClub,
  specialtyOptionsFromCaptains,
  tierOptionsFromCaptains,
} from "@/lib/pilot/captains-club";
import { weightedAverageRating } from "@/lib/reviews/weighted-rating";
import { parseServicesOffered } from "@/lib/pilot/profile";
import { parseProfileExtrasJson } from "@/lib/pilot/profile-extras";
import { PILOT_SERVICE_OPTIONS, type PilotServiceId } from "@/types/pilot";
import type { CaptainClubPilot, CaptainClubStats } from "@/types/captains-club";
import { BADGE_RARITY_RANK } from "@/types/admin-badges";

/** Captain grade unlocks public Captain's Club listing. */
export async function ensureCaptainProfilePublic(
  pilotProfileId: string,
  tierCode: string | null | undefined,
) {
  if (!isCaptainsClubTierCode(tierCode)) return;
  await prisma.pilotProfile.updateMany({
    where: { id: pilotProfileId, isPublic: false },
    data: { isPublic: true },
  });
}

const ACTIVE_SUBSCRIPTION_STATUSES = ["active", "trialing"] as const;

const SERVICE_LABELS = Object.fromEntries(
  PILOT_SERVICE_OPTIONS.map((option) => [option.id, option.label]),
) as Record<PilotServiceId, string>;

function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "P";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

function lastNameFromDisplayName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  return parts[parts.length - 1] ?? "";
}

function formatLocation(
  city: string | null,
  region: string | null,
  country: string | null,
): string {
  return [city, region].filter(Boolean).join(", ") || country || "Location not set";
}

function buildBadges(input: {
  hasApprovedLicense: boolean;
  hasApprovedInsurance: boolean;
  hasCertificate: boolean;
}): CaptainClubPilot["badges"] {
  const badges: CaptainClubPilot["badges"][number][] = ["captain"];
  if (input.hasApprovedLicense || input.hasApprovedInsurance) {
    badges.push("verified");
  }
  if (input.hasCertificate) {
    badges.push("certified");
  }
  if (input.hasApprovedInsurance) {
    badges.push("insured");
  }
  return badges;
}

function tierLabelForCode(tierCode: string, planName: string): string {
  const pricing = TIER_CODE_TO_PRICING_PLAN_CODE[tierCode];
  if (!pricing) return planName.toUpperCase();
  const title = planName.replace(/^A-\d+\s+/i, "").trim();
  return `${pricing} ${title}`.toUpperCase();
}

function pickHighestRarityWing(
  wings: Array<{ title: string; rarity: string }>,
): { wingTypeLabel: string; wingSortKey: string } {
  if (wings.length === 0) {
    return { wingTypeLabel: "", wingSortKey: "~" };
  }

  let best = wings[0]!;
  let bestRank = BADGE_RARITY_RANK[best.rarity as keyof typeof BADGE_RARITY_RANK] ?? -1;
  for (const wing of wings.slice(1)) {
    const rank =
      BADGE_RARITY_RANK[wing.rarity as keyof typeof BADGE_RARITY_RANK] ?? -1;
    if (
      rank > bestRank ||
      (rank === bestRank && wing.title.localeCompare(best.title) < 0)
    ) {
      best = wing;
      bestRank = rank;
    }
  }

  // Higher rarity first when sorting ascending on wingSortKey → use inverted rank.
  const inverted = String(999 - bestRank).padStart(3, "0");
  return {
    wingTypeLabel: best.title,
    wingSortKey: `${inverted}:${best.title.toLowerCase()}`,
  };
}

export async function listCaptainsClubPilots(): Promise<CaptainClubPilot[]> {
  // Active A-6+ membership is the gate (Captain's Club perk). Do not also
  // require isPublic — grade promotion must show captains even if the pilot
  // never toggled directory visibility. Deleted/deactivated users and seed
  // fixtures are filtered out.
  // Keep club profile links working: backfill isPublic for A-6+ members.
  await prisma.pilotProfile.updateMany({
    where: {
      status: "approved",
      isPublic: false,
      user: { status: "active" },
      subscriptions: {
        some: {
          status: { in: [...ACTIVE_SUBSCRIPTION_STATUSES] },
          subscriptionPlan: {
            code: { in: [...CAPTAINS_CLUB_TIER_CODES] },
          },
        },
      },
    },
    data: { isPublic: true },
  });

  const pilots = await prisma.pilotProfile.findMany({
    where: {
      status: "approved",
      user: {
        status: "active",
      },
      subscriptions: {
        some: {
          status: { in: [...ACTIVE_SUBSCRIPTION_STATUSES] },
          subscriptionPlan: {
            code: { in: [...CAPTAINS_CLUB_TIER_CODES] },
          },
        },
      },
    },
    include: {
      user: { select: { memberNumber: true, email: true, status: true } },
      verifications: {
        where: { status: "approved" },
        select: { type: true },
      },
      certificates: { select: { id: true }, take: 1 },
      wings: {
        include: {
          wingDefinition: { select: { title: true, rarity: true } },
        },
      },
      subscriptions: {
        where: { status: { in: [...ACTIVE_SUBSCRIPTION_STATUSES] } },
        include: { subscriptionPlan: { select: { code: true, name: true } } },
        orderBy: { createdAt: "desc" },
        take: 5,
      },
    },
    orderBy: { displayName: "asc" },
  });

  const publicPilots = pilots.filter((pilot) =>
    shouldIncludeInCaptainsClubDirectory({
      email: pilot.user.email,
      displayName: pilot.displayName,
      bio: pilot.bio,
      userStatus: pilot.user.status,
    }),
  );

  if (publicPilots.length === 0) return [];

  const pilotIds = publicPilots.map((pilot) => pilot.id);
  const reviews = await prisma.review.findMany({
    where: {
      targetPilotProfileId: { in: pilotIds },
      status: "published",
    },
    select: { targetPilotProfileId: true, rating: true, createdAt: true },
  });

  const reviewMap = new Map<string, { rating: number; createdAt: Date }[]>();
  for (const review of reviews) {
    if (!review.targetPilotProfileId) continue;
    const ratings = reviewMap.get(review.targetPilotProfileId) ?? [];
    ratings.push({ rating: review.rating, createdAt: review.createdAt });
    reviewMap.set(review.targetPilotProfileId, ratings);
  }

  return publicPilots.map((pilot) => {
    const serviceIds = parseServicesOffered(pilot.servicesOffered) as PilotServiceId[];
    const specialtyLabels = serviceIds.map(
      (serviceId) => SERVICE_LABELS[serviceId] ?? serviceId,
    );
    const approvedTypes = new Set(pilot.verifications.map((entry) => entry.type));
    const ratings = reviewMap.get(pilot.id) ?? [];
    const average = weightedAverageRating(ratings);

    const clubSub = pilot.subscriptions.find((sub) => {
      const code = sub.subscriptionPlan.code;
      return (
        typeof code === "string" &&
        (CAPTAINS_CLUB_TIER_CODES as readonly string[]).includes(code)
      );
    });
    const tierCode = clubSub?.subscriptionPlan.code ?? "A6_CAPTAIN";
    const planName = clubSub?.subscriptionPlan.name ?? "A-6 Captain";

    const { wingTypeLabel, wingSortKey } = pickHighestRarityWing(
      pilot.wings.map((entry) => ({
        title: entry.wingDefinition.title,
        rarity: entry.wingDefinition.rarity,
      })),
    );

    return {
      id: pilot.id,
      initials: initialsFromName(pilot.displayName),
      avatarUrl: parseProfileExtrasJson(pilot.profileExtrasJson).avatarUrl,
      name: pilot.displayName,
      lastName: lastNameFromDisplayName(pilot.displayName),
      memberNumber: displayMemberNumber(pilot.user.memberNumber),
      location: formatLocation(
        pilot.locationCity,
        pilot.locationRegion,
        pilot.locationCountry,
      ),
      regionGroup: regionGroupForCountry(pilot.locationCountry),
      rating: average,
      ratingLabel: average != null ? average.toFixed(1) : "New",
      reviewCount: ratings.length,
      bio: pilot.bio,
      badges: buildBadges({
        hasApprovedLicense: approvedTypes.has("license"),
        hasApprovedInsurance: approvedTypes.has("insurance"),
        hasCertificate: pilot.certificates.length > 0,
      }),
      tierLabel: tierLabelForCode(tierCode, planName),
      tierCode,
      wingTypeLabel,
      wingSortKey,
      serviceIds,
      specialtyLabels,
      profileHref: CAPTAINS_CLUB_ROUTES.pilotProfile(pilot.id),
    };
  });
}

export async function getCaptainsClubPageData(): Promise<{
  captains: CaptainClubPilot[];
  stats: CaptainClubStats;
  regions: string[];
  specialties: { id: PilotServiceId; label: string }[];
  tiers: { code: string; label: string }[];
}> {
  const captains = await listCaptainsClubPilots();
  const stats = buildCaptainClubStats(captains);

  return {
    captains,
    stats,
    regions: regionOptionsFromCaptains(captains),
    specialties: specialtyOptionsFromCaptains(captains),
    tiers: tierOptionsFromCaptains(captains),
  };
}

/** Homepage showcase — highest-rated public Captains Club members. */
export async function listFeaturedHomeCaptains(
  limit = 4,
): Promise<CaptainClubPilot[]> {
  const captains = await listCaptainsClubPilots();
  return sortCaptainsClub(captains, "highest_rated").slice(0, limit);
}
