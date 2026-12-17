import { prisma } from "@/lib/db";

/** Monthly proposal caps from Fast Forward catalog. `null` = unlimited. */
export const MONTHLY_PROPOSAL_LIMIT_BY_TIER: Record<string, number | null> = {
  A1_STUDENT: 3,
  A2_JUNIOR_FLIGHT_OFFICER: 10,
  A3_FLIGHT_OFFICER: 30,
  A4_SENIOR_FLIGHT_OFFICER: null,
  A5_FIRST_OFFICER: null,
  A6_CAPTAIN: null,
  A7_SENIOR_CAPTAIN: null,
  A8_MASTER_CAPTAIN: null,
  A9_FLEET_CAPTAIN: null,
  A10_COMMODORE: null,
};

export function getMonthlyProposalLimit(
  tierCode: string | null | undefined,
): number | null {
  if (!tierCode) return 0;
  if (Object.prototype.hasOwnProperty.call(MONTHLY_PROPOSAL_LIMIT_BY_TIER, tierCode)) {
    return MONTHLY_PROPOSAL_LIMIT_BY_TIER[tierCode] ?? null;
  }
  // Unknown / honorary-style codes default to unlimited once canApply is true.
  return null;
}

export function startOfUtcMonth(now = new Date()): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

export async function countSubmittedProposalsThisMonth(
  pilotProfileId: string,
  now = new Date(),
): Promise<number> {
  const since = startOfUtcMonth(now);
  return prisma.jobApplication.count({
    where: {
      pilotProfileId,
      status: { not: "draft" },
      OR: [
        { submittedAt: { gte: since } },
        { AND: [{ submittedAt: { equals: null } }, { createdAt: { gte: since } }] },
      ],
    },
  });
}

export async function checkMonthlyProposalQuota(
  pilotProfileId: string,
  tierCode: string,
  now = new Date(),
  tierLabel?: string,
): Promise<{ allowed: true; used: number; limit: number | null } | {
  allowed: false;
  used: number;
  limit: number;
  reason: string;
}> {
  const limit = getMonthlyProposalLimit(tierCode);
  const used = await countSubmittedProposalsThisMonth(pilotProfileId, now);
  if (limit == null) {
    return { allowed: true, used, limit: null };
  }
  if (used >= limit) {
    const label = tierLabel?.trim() || "current grade";
    return {
      allowed: false,
      used,
      limit,
      reason: `Your ${label} allows ${limit} proposal${limit === 1 ? "" : "s"} per month. You have used ${used}. Upgrade Fast Forward for a higher monthly limit.`,
    };
  }
  return { allowed: true, used, limit };
}
