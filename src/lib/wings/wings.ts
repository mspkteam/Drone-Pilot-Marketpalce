import type { PilotWing, WingDefinition } from "@/generated/prisma/client";
import { defaultRarityForCode, isBadgeRarity } from "@/lib/admin/badge-display";
import { prisma } from "@/lib/db";
import { notifyAsync, sendNotification } from "@/lib/notifications/notify";
import { membershipTierRank } from "@/lib/wings/conditions";
import type { BadgeRarity } from "@/types/admin-badges";
import type {
  AdminPilotWingDto,
  PilotWingDto,
  PublicPilotWingDto,
  WingAutoRule,
  WingCategory,
  WingDefinitionDto,
  WingSource,
} from "@/types/wing";
import {
  WING_AUTO_RULES,
  WING_CATEGORIES,
} from "@/types/wing";

const definitionInclude = {
  _count: { select: { pilotWings: true } },
} as const;

function slugifyCode(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function resolveRarity(
  stored: string | null | undefined,
  code: string,
): BadgeRarity {
  if (isBadgeRarity(stored)) return stored;
  return defaultRarityForCode(code);
}

function toDefinitionDto(
  row: WingDefinition & { _count?: { pilotWings: number } },
): WingDefinitionDto {
  return {
    id: row.id,
    code: row.code,
    title: row.title,
    description: row.description,
    category: row.category as WingCategory,
    rarity: resolveRarity(row.rarity, row.code),
    iconLabel: row.iconLabel,
    imageUrl: resolveWingCatalogImageUrl(row.code, row.imageUrl),
    autoRule: row.autoRule as WingAutoRule | null,
    ruleParam: row.ruleParam,
    threshold: row.threshold,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    awardedCount: row._count?.pilotWings ?? 0,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toPilotWingDto(
  row: PilotWing & { wingDefinition: WingDefinition },
): PilotWingDto {
  const w = row.wingDefinition;
  return {
    id: row.id,
    pilotProfileId: row.pilotProfileId,
    wingDefinitionId: row.wingDefinitionId,
    code: w.code,
    title: w.title,
    description: w.description,
    category: w.category as WingCategory,
    iconLabel: w.iconLabel,
    imageUrl: resolveWingCatalogImageUrl(w.code, w.imageUrl),
    source: row.source as WingSource,
    earnedAt: row.earnedAt.toISOString(),
  };
}

/**
 * Canonical Remote Air Service wings shown on the Achievements page.
 * Mirrors Figma 808:38130 (six wings, exact titles/descriptions/order).
 * `imageUrl` uses high-res art under /public/wings/request/ (same assets as
 * Request Wings). Admins can still override via Edit; otherwise the tile
 * falls back to the vector icon.
 */
export const DEFAULT_WING_DEFINITIONS: Array<{
  code: string;
  title: string;
  description: string;
  category: WingCategory;
  rarity: BadgeRarity;
  iconLabel: string;
  imageUrl: string;
  autoRule: WingAutoRule;
  ruleParam?: string;
  threshold?: number;
  sortOrder: number;
}> = [
  {
    code: "remote-aviation-crew-silver",
    title: "Remote Aviation Crew — Silver",
    description:
      "Awarded to non-instructor staff performing duties furthering Aerospace Education.",
    category: "community",
    rarity: "COMMON",
    iconLabel: "medal",
    imageUrl: "/wings/request/student.png",
    autoRule: "manual_only",
    sortOrder: 10,
  },
  {
    code: "recreational-aviator-gold",
    title: "Recreational Aviator Wings — Gold",
    description:
      "Awarded to pilot members working toward their FAA Part 107 Remote Pilot Certificate or home country equivalent.",
    category: "milestone",
    rarity: "UNCOMMON",
    iconLabel: "star-outline",
    imageUrl: "/wings/request/recreational.png",
    autoRule: "active_membership",
    sortOrder: 20,
  },
  {
    code: "aviator-wings-basic-silver",
    title: "Aviator Wings, Basic — Silver",
    description:
      "Awarded upon passing the Part 107 written exam; gold wings after TSA background check and permanent certificate issuance.",
    category: "trust",
    rarity: "RARE",
    iconLabel: "star",
    imageUrl: "/wings/request/student.png",
    autoRule: "manual_only",
    sortOrder: 30,
  },
  {
    code: "aviator-wings-basic-gold",
    title: "Aviator Wings, Basic — Gold",
    description: "Awarded to FAA Part 107 Remote Pilot Certificate holders.",
    category: "trust",
    rarity: "EPIC",
    iconLabel: "award",
    imageUrl: "/wings/request/aviator.png",
    autoRule: "approved_verification",
    ruleParam: "license",
    sortOrder: 40,
  },
  {
    code: "aviator-wings-senior",
    title: "Aviator Wings, Senior",
    description:
      "Awarded after 500 remote flight hours OR five Remote Air Service contracts with perfect rating.",
    category: "milestone",
    rarity: "LEGENDARY",
    iconLabel: "trophy",
    imageUrl: "/wings/request/senior.png",
    autoRule: "completed_bookings_count",
    threshold: 5,
    sortOrder: 50,
  },
  {
    code: "aviator-wings-master",
    title: "Aviator Wings, Master",
    description:
      "Awarded after 1,000 remote flight hours OR ten Remote Air Service contracts with perfect rating.",
    category: "milestone",
    rarity: "MYTHIC",
    iconLabel: "trophy",
    imageUrl: "/wings/request/master.png",
    autoRule: "manual_only",
    sortOrder: 60,
  },
];

const CANONICAL_WING_CODES = new Set(
  DEFAULT_WING_DEFINITIONS.map((def) => def.code),
);

const LEGACY_LOWRES_WING_IMAGE_URLS = new Set([
  "/wings/remote-aviation-crew-silver.png",
  "/wings/recreational-aviator-gold.png",
  "/wings/aviator-wings-basic-silver.png",
  "/wings/aviator-wings-basic-gold.png",
  "/wings/aviator-wings-senior.png",
  "/wings/aviator-wings-master.png",
]);

/** Prefer high-res catalog art; leave custom/admin uploads untouched. */
function resolveWingCatalogImageUrl(
  code: string,
  imageUrl: string | null,
): string | null {
  const def = DEFAULT_WING_DEFINITIONS.find((d) => d.code === code);
  if (!def) return imageUrl;
  if (!imageUrl || LEGACY_LOWRES_WING_IMAGE_URLS.has(imageUrl)) {
    return def.imageUrl;
  }
  return imageUrl;
}

/** Keep canonical wing rarities + sharp catalog art aligned with the catalog. */
export async function backfillCanonicalWingRaritiesIfNeeded(): Promise<void> {
  try {
    for (const def of DEFAULT_WING_DEFINITIONS) {
      await prisma.wingDefinition.updateMany({
        where: {
          code: def.code,
          NOT: { rarity: def.rarity },
        },
        data: { rarity: def.rarity },
      });

      // Replace known 44px placeholder paths; leave admin custom uploads alone.
      await prisma.wingDefinition.updateMany({
        where: {
          code: def.code,
          OR: [
            { imageUrl: null },
            { imageUrl: { in: [...LEGACY_LOWRES_WING_IMAGE_URLS] } },
          ],
        },
        data: { imageUrl: def.imageUrl },
      });
    }
  } catch (err) {
    // Stale Prisma client (dev HMR) may not know `rarity` yet — never block the page.
    console.warn(
      "[wings] rarity/image backfill skipped:",
      err instanceof Error ? err.message : err,
    );
  }
}

export async function ensureDefaultWingDefinitions(): Promise<void> {
  for (const def of DEFAULT_WING_DEFINITIONS) {
    await prisma.wingDefinition.upsert({
      where: { code: def.code },
      update: {
        title: def.title,
        description: def.description,
        category: def.category,
        rarity: def.rarity,
        iconLabel: def.iconLabel,
        imageUrl: def.imageUrl,
        autoRule: def.autoRule,
        ruleParam: def.ruleParam ?? null,
        threshold: def.threshold ?? null,
        sortOrder: def.sortOrder,
        isActive: true,
      },
      create: {
        code: def.code,
        title: def.title,
        description: def.description,
        category: def.category,
        rarity: def.rarity,
        iconLabel: def.iconLabel,
        imageUrl: def.imageUrl,
        autoRule: def.autoRule,
        ruleParam: def.ruleParam ?? null,
        threshold: def.threshold ?? null,
        sortOrder: def.sortOrder,
        isActive: true,
      },
    });
  }

  // Retire earlier sample wings that are not part of the Figma set and have
  // never been awarded, so the Achievements page shows exactly the six wings.
  await prisma.wingDefinition.deleteMany({
    where: {
      code: { notIn: [...CANONICAL_WING_CODES] },
      pilotWings: { none: {} },
    },
  });
}

export async function listWingDefinitionsForAdmin(): Promise<WingDefinitionDto[]> {
  const rows = await prisma.wingDefinition.findMany({
    include: definitionInclude,
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
  });
  return rows.map(toDefinitionDto);
}

export async function createWingDefinition(input: {
  code?: string;
  title: string;
  description: string;
  category: string;
  rarity?: string;
  iconLabel?: string | null;
  imageUrl?: string | null;
  autoRule?: string | null;
  ruleParam?: string | null;
  threshold?: number | null;
  sortOrder?: number;
  isActive?: boolean;
}): Promise<
  | { ok: true; definition: WingDefinitionDto }
  | { ok: false; error: string }
> {
  const title = input.title.trim();
  const description = input.description.trim();
  if (!title || description.length < 10) {
    return {
      ok: false,
      error: "Title and description (min 10 chars) are required.",
    };
  }

  const category = input.category as WingCategory;
  if (!WING_CATEGORIES.includes(category)) {
    return { ok: false, error: "Invalid category." };
  }

  const code = (input.code?.trim() || slugifyCode(title)).slice(0, 64);
  if (code.length < 2) {
    return { ok: false, error: "Code is required." };
  }

  const rarity = isBadgeRarity(input.rarity)
    ? input.rarity
    : defaultRarityForCode(code);

  const autoRule = input.autoRule
    ? (input.autoRule as WingAutoRule)
    : ("manual_only" as WingAutoRule);
  if (!WING_AUTO_RULES.includes(autoRule)) {
    return { ok: false, error: "Invalid auto-assign rule." };
  }

  const existing = await prisma.wingDefinition.findUnique({ where: { code } });
  if (existing) {
    return { ok: false, error: "A wing with this code already exists." };
  }

  const row = await prisma.wingDefinition.create({
    data: {
      code,
      title,
      description,
      category,
      rarity,
      iconLabel: input.iconLabel?.trim() || null,
      imageUrl: input.imageUrl?.trim() || null,
      autoRule,
      ruleParam: input.ruleParam?.trim() || null,
      threshold: input.threshold ?? null,
      sortOrder: input.sortOrder ?? 100,
      isActive: input.isActive ?? true,
    },
    include: definitionInclude,
  });

  return { ok: true, definition: toDefinitionDto(row) };
}

export async function updateWingDefinition(
  id: string,
  input: Partial<{
    title: string;
    description: string;
    category: string;
    rarity: string;
    iconLabel: string | null;
    imageUrl: string | null;
    autoRule: string | null;
    ruleParam: string | null;
    threshold: number | null;
    sortOrder: number;
    isActive: boolean;
  }>,
): Promise<
  | { ok: true; definition: WingDefinitionDto }
  | { ok: false; error: string; status?: 404 }
> {
  const existing = await prisma.wingDefinition.findUnique({ where: { id } });
  if (!existing) {
    return { ok: false, error: "Wing definition not found.", status: 404 };
  }

  if (input.category && !WING_CATEGORIES.includes(input.category as WingCategory)) {
    return { ok: false, error: "Invalid category." };
  }

  if (input.rarity !== undefined && !isBadgeRarity(input.rarity)) {
    return { ok: false, error: "Invalid rarity." };
  }

  if (
    input.autoRule &&
    !WING_AUTO_RULES.includes(input.autoRule as WingAutoRule)
  ) {
    return { ok: false, error: "Invalid auto-assign rule." };
  }

  const row = await prisma.wingDefinition.update({
    where: { id },
    data: {
      ...(input.title !== undefined ? { title: input.title.trim() } : {}),
      ...(input.description !== undefined
        ? { description: input.description.trim() }
        : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.rarity !== undefined ? { rarity: input.rarity } : {}),
      ...(input.iconLabel !== undefined
        ? { iconLabel: input.iconLabel?.trim() || null }
        : {}),
      ...(input.imageUrl !== undefined
        ? { imageUrl: input.imageUrl?.trim() || null }
        : {}),
      ...(input.autoRule !== undefined ? { autoRule: input.autoRule } : {}),
      ...(input.ruleParam !== undefined
        ? { ruleParam: input.ruleParam?.trim() || null }
        : {}),
      ...(input.threshold !== undefined ? { threshold: input.threshold } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
    include: definitionInclude,
  });

  return { ok: true, definition: toDefinitionDto(row) };
}

async function pilotMeetsAutoRule(
  pilotProfileId: string,
  def: WingDefinition,
): Promise<boolean> {
  const rule = def.autoRule as WingAutoRule | null;
  if (!rule || rule === "manual_only") return false;

  switch (rule) {
    case "profile_approved": {
      const profile = await prisma.pilotProfile.findUnique({
        where: { id: pilotProfileId },
        select: { status: true },
      });
      return profile?.status === "approved";
    }
    case "active_membership": {
      const sub = await prisma.pilotSubscription.findFirst({
        where: {
          pilotProfileId,
          status: { in: ["active", "trialing"] },
        },
        select: { id: true },
      });
      return Boolean(sub);
    }
    case "membership_tier_min": {
      const requiredCode = def.ruleParam;
      if (!requiredCode) return false;
      const requiredRank = membershipTierRank(requiredCode);
      if (requiredRank <= 0) return false;
      const sub = await prisma.pilotSubscription.findFirst({
        where: {
          pilotProfileId,
          status: { in: ["active", "trialing"] },
        },
        include: { subscriptionPlan: { select: { code: true } } },
        orderBy: { createdAt: "desc" },
      });
      if (!sub) return false;
      return membershipTierRank(sub.subscriptionPlan.code) >= requiredRank;
    }
    case "first_completed_booking": {
      const count = await prisma.booking.count({
        where: { pilotProfileId, status: "completed" },
      });
      return count >= 1;
    }
    case "completed_bookings_count": {
      const threshold = def.threshold ?? 1;
      const count = await prisma.booking.count({
        where: { pilotProfileId, status: "completed" },
      });
      return count >= threshold;
    }
    case "job_applications_count": {
      const threshold = def.threshold ?? 1;
      const count = await prisma.jobApplication.count({
        where: { pilotProfileId },
      });
      return count >= threshold;
    }
    case "five_star_reviews_count": {
      const threshold = def.threshold ?? 1;
      const count = await prisma.review.count({
        where: {
          targetPilotProfileId: pilotProfileId,
          status: "published",
          rating: 5,
        },
      });
      return count >= threshold;
    }
    case "average_rating_min": {
      const tenths = def.threshold ?? 40;
      const minRating = tenths / 10;
      const agg = await prisma.review.aggregate({
        where: {
          targetPilotProfileId: pilotProfileId,
          status: "published",
        },
        _avg: { rating: true },
        _count: { _all: true },
      });
      if (!agg._count._all || agg._avg.rating == null) return false;
      return agg._avg.rating >= minRating;
    }
    case "approved_verification": {
      const type = def.ruleParam ?? "license";
      const row = await prisma.verification.findFirst({
        where: {
          pilotProfileId,
          type,
          status: "approved",
        },
      });
      return Boolean(row);
    }
    case "approved_verifications_count": {
      const threshold = def.threshold ?? 1;
      const count = await prisma.verification.count({
        where: { pilotProfileId, status: "approved" },
      });
      return count >= threshold;
    }
    case "has_certificate": {
      const count = await prisma.pilotCertificate.count({
        where: { pilotProfileId },
      });
      return count >= 1;
    }
    case "certificates_count": {
      const threshold = def.threshold ?? 1;
      const count = await prisma.pilotCertificate.count({
        where: { pilotProfileId },
      });
      return count >= threshold;
    }
    case "has_certificate_template": {
      const slug = def.ruleParam?.trim();
      if (!slug) return false;
      const threshold = def.threshold ?? 1;
      const count = await prisma.pilotCertificate.count({
        where: {
          pilotProfileId,
          template: { slug },
        },
      });
      return count >= threshold;
    }
    default:
      return false;
  }
}

export async function grantWingToPilot(
  pilotProfileId: string,
  wingDefinitionId: string,
  options: {
    source: WingSource;
    assignedByUserId?: string | null;
    metadata?: Record<string, unknown> | null;
  },
): Promise<
  | { ok: true; wing: PilotWingDto; created: boolean }
  | { ok: false; error: string; status: 400 | 404 }
> {
  const [pilot, definition] = await Promise.all([
    prisma.pilotProfile.findUnique({
      where: { id: pilotProfileId },
      select: { id: true, userId: true, displayName: true },
    }),
    prisma.wingDefinition.findUnique({ where: { id: wingDefinitionId } }),
  ]);

  if (!pilot) {
    return { ok: false, error: "Pilot not found.", status: 404 };
  }
  if (!definition || !definition.isActive) {
    return { ok: false, error: "Wing definition not found.", status: 404 };
  }

  const existing = await prisma.pilotWing.findUnique({
    where: {
      pilotProfileId_wingDefinitionId: {
        pilotProfileId,
        wingDefinitionId,
      },
    },
    include: { wingDefinition: true },
  });

  if (existing) {
    // Re-assign still notifies so pilots see the wing in their bell / Digital Wings list.
    notifyAsync(async () => {
      await sendNotification({
        userId: pilot.userId,
        type: "wing_earned",
        title: "Digital Wing assigned",
        body: `Admin confirmed "${definition.title}" is on your Digital Wings.`,
        payload: {
          wingDefinitionId: definition.id,
          pilotWingId: existing.id,
          alreadyHeld: true,
        },
      });
    });
    return {
      ok: true,
      wing: toPilotWingDto(existing),
      created: false,
    };
  }

  const row = await prisma.pilotWing.create({
    data: {
      pilotProfileId,
      wingDefinitionId,
      source: options.source,
      assignedByUserId: options.assignedByUserId ?? null,
      metadata: options.metadata
        ? JSON.stringify(options.metadata)
        : null,
    },
    include: { wingDefinition: true },
  });

  notifyAsync(async () => {
    await sendNotification({
      userId: pilot.userId,
      type: "wing_earned",
      title: "Digital Wing earned",
      body: `You earned "${definition.title}" — ${definition.description}`,
      payload: {
        wingDefinitionId: definition.id,
        pilotWingId: row.id,
      },
    });
  });

  return { ok: true, wing: toPilotWingDto(row), created: true };
}

export async function revokeWingFromPilot(
  pilotWingId: string,
): Promise<
  | { ok: true; deletedId: string }
  | { ok: false; error: string; status: 404 }
> {
  const existing = await prisma.pilotWing.findUnique({
    where: { id: pilotWingId },
    select: { id: true },
  });

  if (!existing) {
    return { ok: false, error: "Awarded wing not found.", status: 404 };
  }

  await prisma.pilotWing.delete({ where: { id: pilotWingId } });
  return { ok: true, deletedId: pilotWingId };
}

export async function evaluateAndAssignWings(
  pilotProfileId: string,
): Promise<PilotWingDto[]> {
  const definitions = await prisma.wingDefinition.findMany({
    where: {
      isActive: true,
      autoRule: { not: "manual_only" },
    },
  });

  const awarded: PilotWingDto[] = [];

  for (const def of definitions) {
    const meets = await pilotMeetsAutoRule(pilotProfileId, def);
    if (!meets) continue;

    const result = await grantWingToPilot(pilotProfileId, def.id, {
      source: "auto",
      metadata: { rule: def.autoRule },
    });

    if (result.ok && result.created) {
      awarded.push(result.wing);
    }
  }

  return awarded;
}

export async function listPilotWings(
  pilotProfileId: string,
): Promise<PilotWingDto[]> {
  const rows = await prisma.pilotWing.findMany({
    where: { pilotProfileId },
    include: { wingDefinition: true },
    orderBy: { earnedAt: "desc" },
  });
  return rows.map(toPilotWingDto);
}

export async function listPublicPilotWings(
  pilotProfileId: string,
): Promise<PublicPilotWingDto[]> {
  const rows = await prisma.pilotWing.findMany({
    where: {
      pilotProfileId,
      wingDefinition: { isActive: true },
    },
    include: { wingDefinition: true },
    orderBy: { earnedAt: "desc" },
  });

  const sorted = [...rows].sort(
    (a, b) => a.wingDefinition.sortOrder - b.wingDefinition.sortOrder,
  );

  return sorted.map((r) => ({
    code: r.wingDefinition.code,
    title: r.wingDefinition.title,
    description: r.wingDefinition.description,
    category: r.wingDefinition.category as WingCategory,
    rarity: resolveRarity(r.wingDefinition.rarity, r.wingDefinition.code),
    iconLabel: r.wingDefinition.iconLabel,
    imageUrl: resolveWingCatalogImageUrl(
      r.wingDefinition.code,
      r.wingDefinition.imageUrl,
    ),
    earnedAt: r.earnedAt.toISOString(),
  }));
}

export { pickHighestPublicWing } from "@/lib/wings/pick-highest";

export async function listRecentPilotWingsForAdmin(
  limit = 25,
): Promise<AdminPilotWingDto[]> {
  const rows = await prisma.pilotWing.findMany({
    include: {
      wingDefinition: true,
      pilotProfile: {
        include: { user: { select: { email: true } } },
      },
    },
    orderBy: { earnedAt: "desc" },
    take: limit,
  });

  return rows.map((r) => ({
    ...toPilotWingDto(r),
    pilot: {
      id: r.pilotProfile.id,
      displayName: r.pilotProfile.displayName,
      email: r.pilotProfile.user.email,
    },
  }));
}

export async function listPilotsForWingAssign() {
  const pilots = await prisma.pilotProfile.findMany({
    where: { status: "approved" },
    include: { user: { select: { email: true } } },
    orderBy: { displayName: "asc" },
  });
  return pilots.map((p) => ({
    id: p.id,
    displayName: p.displayName,
    email: p.user.email,
  }));
}
