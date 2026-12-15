import { CAPTAINS_CLUB_TIER_CODES } from "@/lib/membership/tiers";
import { isDeliverableEmailAddress } from "@/lib/notifications/smtp-config";
import { PILOT_SERVICE_OPTIONS, type PilotServiceId } from "@/types/pilot";
import type {
  CaptainClubPilot,
  CaptainClubStats,
  CaptainSortOption,
} from "@/types/captains-club";

export function isCaptainsClubTierCode(
  code: string | null | undefined,
): boolean {
  return (
    typeof code === "string" &&
    (CAPTAINS_CLUB_TIER_CODES as readonly string[]).includes(code)
  );
}

/**
 * Public Captain's Club should list real A-6+ members, but hide seed/QA
 * accounts that use non-deliverable emails or obvious demo names.
 */
export function shouldIncludeInCaptainsClubDirectory(input: {
  email: string;
  displayName: string;
  bio: string | null;
}): boolean {
  if (!isDeliverableEmailAddress(input.email)) return false;
  if (/^(demo|seeded)\b/i.test(input.displayName.trim())) return false;
  const bio = (input.bio ?? "").trim();
  if (bio && /^(test[\s.]*)+$/i.test(bio)) return false;
  return true;
}

const EU_COUNTRY_CODES = new Set([
  "AT",
  "BE",
  "CH",
  "DE",
  "DK",
  "ES",
  "FI",
  "FR",
  "GB",
  "IE",
  "IT",
  "NL",
  "NO",
  "PL",
  "PT",
  "SE",
]);

export function regionGroupForCountry(country: string | null | undefined): string {
  const code = country?.trim().toUpperCase();
  if (!code) return "Other";
  if (code === "US" || code === "CA" || code === "MX") return "North America";
  if (EU_COUNTRY_CODES.has(code)) return "Western Europe";
  return "Other";
}

function badgeLabel(badge: CaptainClubPilot["badges"][number]): string {
  switch (badge) {
    case "captain":
      return "A-6 CAPTAIN";
    case "verified":
      return "VERIFIED";
    case "certified":
      return "CERTIFIED";
    case "insured":
      return "INSURED";
    default:
      return badge;
  }
}

export function getCaptainBadgeLabel(badge: CaptainClubPilot["badges"][number]): string {
  return badgeLabel(badge);
}

export function filterCaptainsClub(
  captains: readonly CaptainClubPilot[],
  query: string,
  region: string | null,
  specialty: PilotServiceId | null,
): CaptainClubPilot[] {
  const normalizedQuery = query.trim().toLowerCase();

  return captains.filter((captain) => {
    if (region && region !== "all" && captain.regionGroup !== region) {
      return false;
    }

    if (specialty && !captain.serviceIds.includes(specialty)) {
      return false;
    }

    if (!normalizedQuery) return true;

    const searchable = [
      captain.name,
      captain.lastName,
      captain.memberNumber ?? "",
      captain.location,
      captain.bio ?? "",
      captain.tierLabel,
      captain.wingTypeLabel,
      ...captain.specialtyLabels,
    ]
      .join(" ")
      .toLowerCase();

    return searchable.includes(normalizedQuery);
  });
}

export function sortCaptainsClub(
  captains: readonly CaptainClubPilot[],
  sortBy: CaptainSortOption,
): CaptainClubPilot[] {
  const sorted = [...captains];

  sorted.sort((a, b) => {
    switch (sortBy) {
      case "name_asc":
        return a.name.localeCompare(b.name);
      case "name_desc":
        return b.name.localeCompare(a.name);
      case "last_name_asc": {
        const byLast = a.lastName.localeCompare(b.lastName);
        return byLast !== 0 ? byLast : a.name.localeCompare(b.name);
      }
      case "last_name_desc": {
        const byLast = b.lastName.localeCompare(a.lastName);
        return byLast !== 0 ? byLast : a.name.localeCompare(b.name);
      }
      case "member_number": {
        const aNum = a.memberNumber ?? "999999";
        const bNum = b.memberNumber ?? "999999";
        const byMember = aNum.localeCompare(bNum);
        return byMember !== 0 ? byMember : a.name.localeCompare(b.name);
      }
      case "wing_type": {
        const byWing = a.wingSortKey.localeCompare(b.wingSortKey);
        return byWing !== 0 ? byWing : a.name.localeCompare(b.name);
      }
      case "most_reviews":
        return b.reviewCount - a.reviewCount;
      case "highest_rated":
      default: {
        const ratingA = a.rating ?? 0;
        const ratingB = b.rating ?? 0;
        if (ratingB !== ratingA) return ratingB - ratingA;
        return b.reviewCount - a.reviewCount;
      }
    }
  });

  return sorted;
}

export function buildCaptainClubStats(captains: readonly CaptainClubPilot[]): CaptainClubStats {
  const ratings = captains
    .map((captain) => captain.rating)
    .filter((rating): rating is number => rating != null);

  const avgRating =
    ratings.length > 0
      ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length
      : null;

  const roundedAverage =
    avgRating != null ? Math.round(avgRating * 10) / 10 : null;

  const verifiedCount = captains.filter((captain) =>
    captain.badges.includes("verified"),
  ).length;

  const regions = new Set(
    captains
      .map((captain) => captain.regionGroup)
      .filter((region) => region !== "Other"),
  );

  return {
    activeCaptains: captains.length,
    verifiedProfilesLabel:
      captains.length === 0
        ? "—"
        : verifiedCount === captains.length
          ? "100%"
          : `${Math.round((verifiedCount / captains.length) * 100)}%`,
    regionsCovered: regions.size,
    averageRatingLabel:
      roundedAverage != null ? `${roundedAverage.toFixed(1)}/5` : "New",
  };
}

export function specialtyOptionsFromCaptains(
  captains: readonly CaptainClubPilot[],
): { id: PilotServiceId; label: string }[] {
  const specialtyIds = new Set<PilotServiceId>();
  for (const captain of captains) {
    for (const serviceId of captain.serviceIds) {
      specialtyIds.add(serviceId);
    }
  }

  return PILOT_SERVICE_OPTIONS.filter((option) => specialtyIds.has(option.id)).map(
    (option) => ({ id: option.id, label: option.label }),
  );
}

export function regionOptionsFromCaptains(captains: readonly CaptainClubPilot[]): string[] {
  return Array.from(
    new Set(captains.map((captain) => captain.regionGroup).filter((r) => r !== "Other")),
  ).sort();
}
