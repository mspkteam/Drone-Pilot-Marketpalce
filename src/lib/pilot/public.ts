import { prisma } from "@/lib/db";
import { listCertificatesForPilot } from "@/lib/certificates/certificate";
import { getPilotMembershipSummary } from "@/lib/membership/membership";
import { CAPTAINS_CLUB_TIER_CODES } from "@/lib/membership/tiers";
import { weightedAverageRating } from "@/lib/reviews/weighted-rating";
import { parseServicesOffered } from "@/lib/pilot/profile";
import { publicPilotServiceLabels } from "@/lib/pilot/pilot-profile-service-chips";
import { parseLanguageList } from "@/lib/pilot/format";
import { parseProfileExtrasJson } from "@/lib/pilot/profile-extras";
import { parsePortfolioJson } from "@/lib/pilot/portfolio";
import { getApprovedVerificationTypes, listVerificationsForPilot } from "@/lib/verification/verification";
import { approvedProfileCredentials } from "@/lib/pilot/verification-documents-catalog";
import { pickHighestPublicWing } from "@/lib/wings/pick-highest";
import { listPublicPilotWings } from "@/lib/wings/wings";
import type { PilotServiceId } from "@/types/pilot";

const ACTIVE_SUBSCRIPTION_STATUSES = ["active", "trialing"] as const;

async function hasActiveCaptainsClubMembership(
  pilotProfileId: string,
): Promise<boolean> {
  const count = await prisma.pilotSubscription.count({
    where: {
      pilotProfileId,
      status: { in: [...ACTIVE_SUBSCRIPTION_STATUSES] },
      subscriptionPlan: {
        code: { in: [...CAPTAINS_CLUB_TIER_CODES] },
      },
    },
  });
  return count > 0;
}
import type {
  PublicPilotCertificateDto,
  PublicPilotListItemDto,
  PublicPilotMembershipDto,
  PublicPilotProfileDto,
  PublicPilotReviewDto,
} from "@/types/public-pilot";

async function getReviewStatsForPilots(pilotProfileIds: string[]) {
  if (pilotProfileIds.length === 0) return new Map<string, { average: number | null; count: number }>();

  const reviews = await prisma.review.findMany({
    where: {
      targetPilotProfileId: { in: pilotProfileIds },
      status: "published",
    },
    select: { targetPilotProfileId: true, rating: true, createdAt: true },
  });

  const map = new Map<string, { ratings: { rating: number; createdAt: Date }[] }>();
  for (const r of reviews) {
    if (!r.targetPilotProfileId) continue;
    const entry = map.get(r.targetPilotProfileId) ?? { ratings: [] };
    entry.ratings.push({ rating: r.rating, createdAt: r.createdAt });
    map.set(r.targetPilotProfileId, entry);
  }

  const result = new Map<string, { average: number | null; count: number }>();
  for (const [id, { ratings }] of map) {
    result.set(id, {
      average: weightedAverageRating(ratings),
      count: ratings.length,
    });
  }
  return result;
}

function toListItem(
  profile: {
    id: string;
    displayName: string;
    bio: string | null;
    locationCity: string | null;
    locationRegion: string | null;
    locationCountry: string | null;
    servicesOffered: string;
    hourlyRateMin: number | null;
    hourlyRateMax: number | null;
    profileExtrasJson?: string | null;
  },
  stats: { average: number | null; count: number },
): PublicPilotListItemDto {
  return {
    id: profile.id,
    displayName: profile.displayName,
    bio: profile.bio,
    locationCity: profile.locationCity,
    locationRegion: profile.locationRegion,
    locationCountry: profile.locationCountry,
    servicesOffered: parseServicesOffered(profile.servicesOffered) as PilotServiceId[],
    hourlyRateMin: profile.hourlyRateMin,
    hourlyRateMax: profile.hourlyRateMax,
    averageRating: stats.average,
    reviewCount: stats.count,
    avatarUrl: parseProfileExtrasJson(profile.profileExtrasJson).avatarUrl,
  };
}

export async function listPublicPilots(options?: {
  /** Client Find a Pilot lists approved pilots even if isPublic is still false. */
  includeUnlistedApproved?: boolean;
}): Promise<PublicPilotListItemDto[]> {
  const pilots = await prisma.pilotProfile.findMany({
    where: options?.includeUnlistedApproved
      ? { status: "approved" }
      : { status: "approved", isPublic: true },
    orderBy: { displayName: "asc" },
  });

  const stats = await getReviewStatsForPilots(pilots.map((p) => p.id));

  return pilots.map((p) =>
    toListItem(p, stats.get(p.id) ?? { average: null, count: 0 }),
  );
}

export async function getPublicPilotById(
  id: string,
  options?: {
    viewerUserId?: string | null;
    /** Authenticated clients may view approved pilots even before isPublic is set. */
    viewerRole?: string | null;
  },
): Promise<PublicPilotProfileDto | null> {
  const profile = await prisma.pilotProfile.findUnique({
    where: { id },
  });

  if (!profile) return null;

  const isOwner =
    Boolean(options?.viewerUserId) &&
    profile.userId === options?.viewerUserId;
  const isClientViewer = options?.viewerRole === "client";
  const isApproved = profile.status === "approved";
  const publiclyListed = isApproved && profile.isPublic;
  const clientCanViewApproved = isClientViewer && isApproved;
  // Captains Club links to /pilots/[id] — club members must be publicly viewable
  // even if isPublic was never toggled (common after grade promotion).
  const clubCaptainVisible =
    isApproved && (await hasActiveCaptainsClubMembership(profile.id));

  if (
    !isOwner &&
    !publiclyListed &&
    !clientCanViewApproved &&
    !clubCaptainVisible
  ) {
    return null;
  }

  if (clubCaptainVisible && !profile.isPublic) {
    await prisma.pilotProfile.updateMany({
      where: { id: profile.id, isPublic: false },
      data: { isPublic: true },
    });
  }

  const stats = await getReviewStatsForPilots([profile.id]);
  const stat = stats.get(profile.id) ?? { average: null, count: 0 };

  const reviews = await prisma.review.findMany({
    where: {
      targetPilotProfileId: profile.id,
      status: "published",
      rating: 5,
    },
    include: {
      authorUser: {
        select: {
          clientProfile: { select: { contactName: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  const recentReviews: PublicPilotReviewDto[] = reviews.map((r) => ({
    id: r.id,
    rating: r.rating,
    comment: r.comment,
    authorLabel: r.authorUser.clientProfile?.contactName ?? "Client",
    createdAt: r.createdAt.toISOString(),
  }));

  const [verifiedTypes, wings, certRows, membershipSummary, verifications] =
    await Promise.all([
      getApprovedVerificationTypes(profile.id),
      listPublicPilotWings(profile.id),
      listCertificatesForPilot(profile.id),
      getPilotMembershipSummary(profile.id),
      listVerificationsForPilot(profile.id),
    ]);

  const certificates: PublicPilotCertificateDto[] = certRows.map((c) => ({
    id: c.id,
    certificateNumber: c.certificateNumber,
    templateName: c.templateName,
    issuedAt: c.issuedAt,
  }));

  const approvedCredentials = approvedProfileCredentials(verifications);
  const highestWing = pickHighestPublicWing(wings);

  const membership: PublicPilotMembershipDto | null = membershipSummary
    ? {
        tierCode: membershipSummary.tier.code,
        tierName: membershipSummary.tier.name,
        status: membershipSummary.status,
        jobVisibilityDelayHours:
          membershipSummary.tier.jobVisibilityDelayHours,
        canApply: membershipSummary.tier.canApply,
        canViewJobs: membershipSummary.tier.canViewJobs,
        instructorEligible: membershipSummary.tier.instructorEligible,
      }
    : null;

  const extras = parseProfileExtrasJson(profile.profileExtrasJson);
  const servicesOffered = parseServicesOffered(
    profile.servicesOffered,
  ) as PilotServiceId[];

  return {
    ...toListItem(profile, stat),
    serviceRadiusKm: profile.serviceRadiusKm,
    callSign: extras.callSign.trim() || null,
    languages: parseLanguageList(extras.languages),
    serviceLabels: publicPilotServiceLabels(
      servicesOffered,
      extras.localChipIds,
    ),
    licenseCountry: profile.licenseCountry?.trim() || null,
    mainDrones: extras.mainDrones,
    payloads: extras.payloads,
    portfolio: parsePortfolioJson(profile.portfolioJson),
    verifiedTypes,
    approvedCredentials,
    recentReviews,
    wings,
    highestWing,
    certificates,
    membership,
    instructorListed: profile.instructorAddonActive,
    isFoundingPilot: profile.isFoundingPilot,
  };
}
