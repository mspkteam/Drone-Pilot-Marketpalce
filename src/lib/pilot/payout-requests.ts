import { prisma } from "@/lib/db";
import { notifyAsync, sendNotification } from "@/lib/notifications/notify";
import type {
  PilotPayoutRequestItemDto,
  PilotPayoutRequestsResponseDto,
} from "@/types/pilot-payout";

function releasableNet(amountNet: number, changeOrderReleasedNet: number): number {
  return Math.max(0, Number((amountNet - changeOrderReleasedNet).toFixed(2)));
}

function mapItem(row: {
  id: string;
  bookingId: string;
  amountNet: number;
  amountGross: number;
  currency: string;
  changeOrderReleasedNet: number;
  payoutRequestedAt: Date | null;
  booking: {
    completedAt: Date | null;
    job: { title: string };
    pilotProfile: {
      stripeConnectAccountId: string | null;
      stripeConnectStatus: string | null;
    };
  };
}): PilotPayoutRequestItemDto {
  const pilot = row.booking.pilotProfile;
  const connectReady =
    Boolean(pilot.stripeConnectAccountId) &&
    pilot.stripeConnectStatus === "complete";

  return {
    paymentId: row.id,
    bookingId: row.bookingId,
    jobTitle: row.booking.job.title,
    amountNet: row.amountNet,
    amountGross: row.amountGross,
    currency: row.currency,
    releasableNet: releasableNet(row.amountNet, row.changeOrderReleasedNet),
    payoutRequestedAt: row.payoutRequestedAt?.toISOString() ?? null,
    completedAt: row.booking.completedAt?.toISOString() ?? null,
    connectReady,
  };
}

/** Held Stripe escrow on completed, undisputed bookings for this pilot. */
export async function listPilotPayoutRequestables(
  pilotUserId: string,
): Promise<PilotPayoutRequestsResponseDto> {
  const rows = await prisma.payment.findMany({
    where: {
      payeeUserId: pilotUserId,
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
              stripeConnectAccountId: true,
              stripeConnectStatus: true,
            },
          },
        },
      },
    },
    orderBy: [{ payoutRequestedAt: "asc" }, { createdAt: "asc" }],
  });

  const items = rows.map(mapItem).filter((item) => item.releasableNet > 0);
  const currency = items[0]?.currency ?? "USD";
  const connectReady = items[0]?.connectReady ?? false;

  const alreadyRequested = items.filter((item) => item.payoutRequestedAt);
  const requestable = items.filter((item) => !item.payoutRequestedAt);

  return {
    items,
    summary: {
      requestableCount: requestable.length,
      requestableTotal: requestable.reduce((sum, item) => sum + item.releasableNet, 0),
      alreadyRequestedCount: alreadyRequested.length,
      alreadyRequestedTotal: alreadyRequested.reduce(
        (sum, item) => sum + item.releasableNet,
        0,
      ),
      currency,
      connectReady,
    },
  };
}

export type RequestPilotPayoutResult =
  | {
      ok: true;
      requested: number;
      totalAmount: number;
      currency: string;
      items: PilotPayoutRequestItemDto[];
    }
  | { ok: false; error: string; status: number };

/**
 * Pilot marks held completed escrow for admin Run Payouts selection.
 * Does not transfer funds — admin still releases via Stripe Connect.
 */
export async function requestPilotPayouts(
  pilotUserId: string,
  paymentIds: string[],
): Promise<RequestPilotPayoutResult> {
  const uniqueIds = [...new Set(paymentIds.map((id) => id.trim()).filter(Boolean))];
  if (uniqueIds.length === 0) {
    return { ok: false, error: "Select at least one payout to request.", status: 400 };
  }

  const rows = await prisma.payment.findMany({
    where: {
      id: { in: uniqueIds },
      payeeUserId: pilotUserId,
      provider: "stripe",
      status: "held",
      booking: {
        status: "completed",
        dispute: null,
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
        },
      },
    },
  });

  if (rows.length !== uniqueIds.length) {
    return {
      ok: false,
      error:
        "One or more payments are not eligible. Only held escrow on completed jobs can be requested.",
      status: 400,
    };
  }

  const now = new Date();
  const toMark = rows.filter((row) => !row.payoutRequestedAt);
  if (toMark.length === 0) {
    return {
      ok: false,
      error: "Those payouts were already requested.",
      status: 409,
    };
  }

  await prisma.payment.updateMany({
    where: { id: { in: toMark.map((row) => row.id) } },
    data: { payoutRequestedAt: now },
  });

  const items = toMark.map((row) =>
    mapItem({
      ...row,
      payoutRequestedAt: now,
    }),
  );
  const totalAmount = items.reduce((sum, item) => sum + item.releasableNet, 0);
  const currency = items[0]?.currency ?? "USD";
  const pilotName = toMark[0]?.booking.pilotProfile.displayName ?? "A pilot";

  notifyAsync(async () => {
    const admins = await prisma.user.findMany({
      where: {
        role: { in: ["super_admin", "admin", "moderator"] },
        status: "active",
      },
      select: { id: true },
    });
    const missionLabel =
      items.length === 1
        ? `"${items[0]!.jobTitle}"`
        : `${items.length} completed missions`;
    for (const admin of admins) {
      await sendNotification({
        userId: admin.id,
        type: "payment_update",
        title: "Pilot payout requested",
        body: `${pilotName} requested release of $${totalAmount.toFixed(2)} ${currency} for ${missionLabel}. Select it under Commissions → Run Payouts.`,
        payload: { payouts: true, area: "admin" },
        forceEmail: true,
      });
    }
  });

  return {
    ok: true,
    requested: items.length,
    totalAmount,
    currency,
    items,
  };
}
