import { prisma } from "@/lib/db";
import type { AdminEligiblePayoutItemDto } from "@/types/pilot-payout";

function releasableNet(amountNet: number, changeOrderReleasedNet: number): number {
  return Math.max(0, Number((amountNet - changeOrderReleasedNet).toFixed(2)));
}

/**
 * Held completed escrow for Run Payouts.
 * Includes not-yet-requested rows for visibility; only pilot-requested rows are releasable.
 */
export async function listAdminEligiblePayouts(): Promise<AdminEligiblePayoutItemDto[]> {
  const rows = await prisma.payment.findMany({
    where: {
      provider: "stripe",
      status: "held",
      booking: {
        status: "completed",
        OR: [
          { dispute: null },
          { dispute: { status: { in: ["resolved", "closed"] } } },
        ],
      },
    },
    include: {
      booking: {
        select: {
          completedAt: true,
          job: { select: { title: true } },
          pilotProfile: {
            select: {
              displayName: true,
              stripeConnectAccountId: true,
              stripeConnectStatus: true,
            },
          },
          clientProfile: {
            select: { contactName: true, companyName: true },
          },
        },
      },
    },
    orderBy: [
      { payoutRequestedAt: "asc" },
      { createdAt: "asc" },
    ],
  });

  return rows
    .map((row) => {
      const pilot = row.booking.pilotProfile;
      const connectReady =
        Boolean(pilot.stripeConnectAccountId) &&
        pilot.stripeConnectStatus === "complete";
      const net = releasableNet(row.amountNet, row.changeOrderReleasedNet);
      return {
        paymentId: row.id,
        bookingId: row.bookingId,
        missionTitle: row.booking.job.title,
        pilotName: pilot.displayName,
        clientName:
          row.booking.clientProfile.companyName ??
          row.booking.clientProfile.contactName,
        amountNet: row.amountNet,
        releasableNet: net,
        currency: row.currency,
        payoutRequestedAt: row.payoutRequestedAt?.toISOString() ?? null,
        completedAt: row.booking.completedAt?.toISOString() ?? null,
        connectReady,
        releaseNote: row.releaseNote,
      } satisfies AdminEligiblePayoutItemDto;
    })
    .filter((row) => row.releasableNet > 0);
}
