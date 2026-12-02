import type { AdminActionQueueItem } from "@/types/admin-operations";

export type CriticalQueueCounts = {
  pendingVerifications: number;
  pendingPilots: number;
  pendingClients: number;
  pendingJobs: number;
  openDisputes: number;
  payoutRequests: number;
  pendingWingRequests: number;
};

/**
 * Build the admin Critical action queue from live counts.
 * Highest-risk items first; empty counts are omitted.
 */
export function buildCriticalActionQueueItems(
  counts: CriticalQueueCounts,
): AdminActionQueueItem[] {
  const items: AdminActionQueueItem[] = [];

  if (counts.openDisputes > 0) {
    items.push({
      id: "critical-disputes",
      typeLabel: "OPEN DISPUTES",
      text:
        counts.openDisputes === 1
          ? "1 dispute needs investigation"
          : `${counts.openDisputes} disputes need investigation`,
      actionLabel: "REVIEW",
      href: "/dashboard/admin/disputes",
      tone: "red",
      icon: "alert",
    });
  }

  if (counts.payoutRequests > 0) {
    items.push({
      id: "critical-payout-requests",
      typeLabel: "PAYOUT REQUESTS",
      text:
        counts.payoutRequests === 1
          ? "1 pilot requested a payout release"
          : `${counts.payoutRequests} pilots requested payout release`,
      actionLabel: "RUN",
      href: "/dashboard/admin/payments",
      tone: "gold",
      icon: "wallet",
    });
  }

  if (counts.pendingVerifications > 0) {
    items.push({
      id: "critical-verifications",
      typeLabel: "OFFICER VERIFICATION",
      text:
        counts.pendingVerifications === 1
          ? "1 verification waiting for review"
          : `${counts.pendingVerifications} verifications waiting for review`,
      actionLabel: "REVIEW",
      href: "/dashboard/admin/verifications",
      tone: "gold",
      icon: "shield",
    });
  }

  if (counts.pendingJobs > 0) {
    items.push({
      id: "critical-jobs",
      typeLabel: "JOB APPROVAL",
      text:
        counts.pendingJobs === 1
          ? "1 job pending approval"
          : `${counts.pendingJobs} jobs pending approval`,
      actionLabel: "APPROVE",
      href: "/dashboard/admin/jobs",
      tone: "gold",
      icon: "briefcase",
    });
  }

  if (counts.pendingPilots > 0) {
    items.push({
      id: "critical-pilots",
      typeLabel: "PILOT APPLICATION",
      text:
        counts.pendingPilots === 1
          ? "1 pilot application pending review"
          : `${counts.pendingPilots} pilot applications pending review`,
      actionLabel: "APPROVE",
      href: "/dashboard/admin/pilots",
      tone: "gold",
      icon: "user-plus",
    });
  }

  if (counts.pendingClients > 0) {
    items.push({
      id: "critical-clients",
      typeLabel: "CLIENT APPLICATION",
      text:
        counts.pendingClients === 1
          ? "1 client application pending review"
          : `${counts.pendingClients} client applications pending review`,
      actionLabel: "APPROVE",
      href: "/dashboard/admin/clients",
      tone: "gold",
      icon: "users",
    });
  }

  if (counts.pendingWingRequests > 0) {
    items.push({
      id: "critical-wings",
      typeLabel: "WING REQUESTS",
      text:
        counts.pendingWingRequests === 1
          ? "1 wing request awaiting review"
          : `${counts.pendingWingRequests} wing requests awaiting review`,
      actionLabel: "REVIEW",
      href: "/dashboard/admin/verifications",
      tone: "gold",
      icon: "clipboard",
    });
  }

  return items.slice(0, 7);
}
