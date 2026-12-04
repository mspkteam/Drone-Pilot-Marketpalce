import { calculateCommission } from "@/lib/commission/constants";
import { getEffectiveCommissionRate } from "@/lib/admin/platform-settings";
import { prisma } from "@/lib/db";
import { formatMissionDisplayId } from "@/lib/admin/dispute-center-filters";
import type {
  AdminCommissionLedgerRowDto,
  AdminCommissionStatsDto,
  AdminCommissionsResponseDto,
  CommissionLedgerStatus,
} from "@/types/admin-commissions";

/**
 * Map payment/commission into ledger badge status.
 * PENDING = Stripe escrow held on a completed booking (admin Run Payouts eligible).
 * SETTLED = commission collected / internal ledger / escrow already released.
 * HELD = everything else (unpaid, in-progress, disputed, failed).
 */
function mapLedgerStatus(input: {
  provider: string;
  paymentStatus: string;
  commissionStatus: string | null;
  bookingStatus: string;
  hasOpenDispute: boolean;
}): CommissionLedgerStatus {
  const { provider, paymentStatus, commissionStatus, bookingStatus, hasOpenDispute } =
    input;

  if (commissionStatus === "collected" || paymentStatus === "succeeded") {
    return "SETTLED";
  }
  if (
    commissionStatus === "waived" ||
    paymentStatus === "refunded" ||
    paymentStatus === "failed" ||
    paymentStatus === "held_dispute" ||
    hasOpenDispute
  ) {
    return "HELD";
  }
  if (
    provider === "stripe" &&
    paymentStatus === "held" &&
    bookingStatus === "completed" &&
    !hasOpenDispute
  ) {
    return "PENDING";
  }
  // Unpaid escrow, in-progress bookings, internal calculated leftovers, etc.
  return "HELD";
}

function commissionAmount(amountGross: number, rate: number): number {
  return calculateCommission(amountGross, rate).amount;
}

function growthSubtext(current: number, previous: number): string {
  if (previous <= 0) {
    return current > 0 ? "+100%" : "—";
  }
  const pct = Math.round(((current - previous) / previous) * 100);
  return pct >= 0 ? `+${pct}%` : `${pct}%`;
}

export async function getAdminCommissionsData(): Promise<AdminCommissionsResponseDto> {
  const commissionRate = await getEffectiveCommissionRate();
  const ratePercent = Math.round(commissionRate * 100);

  // Heal legacy internal rows so they don't look like releasable payouts.
  await prisma.commission.updateMany({
    where: {
      status: "calculated",
      payment: { provider: "internal", status: "succeeded" },
    },
    data: { status: "collected" },
  });

  // Backfill commission rows for held Stripe escrow that never got one.
  const missingCommission = await prisma.payment.findMany({
    where: {
      provider: "stripe",
      status: { in: ["held", "held_dispute", "succeeded"] },
      commission: null,
    },
    select: {
      id: true,
      bookingId: true,
      amountGross: true,
      amountNet: true,
      currency: true,
      status: true,
      booking: { select: { commissionRate: true } },
    },
    take: 100,
  });
  for (const row of missingCommission) {
    const rate = row.booking.commissionRate ?? commissionRate;
    const amount = commissionAmount(row.amountGross, rate);
    const existing = await prisma.commission.findUnique({
      where: { bookingId: row.bookingId },
      select: { status: true, paymentId: true },
    });
    if (existing) {
      // Orphan commission on the booking (no paymentId link) — link only.
      // Never downgrade collected / rewrite settled amounts.
      if (!existing.paymentId) {
        await prisma.commission.update({
          where: { bookingId: row.bookingId },
          data: {
            paymentId: row.id,
            ...(existing.status !== "collected" && row.status === "succeeded"
              ? { status: "collected" }
              : {}),
          },
        });
      }
      continue;
    }
    await prisma.commission.create({
      data: {
        bookingId: row.bookingId,
        paymentId: row.id,
        rate,
        amount,
        currency: row.currency,
        status: row.status === "succeeded" ? "collected" : "calculated",
      },
    });
  }

  const payments = await prisma.payment.findMany({
    include: {
      commission: true,
      booking: {
        include: {
          job: { select: { id: true, title: true } },
          pilotProfile: { select: { displayName: true } },
          clientProfile: { select: { contactName: true, companyName: true } },
          dispute: { select: { status: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  if (payments.length === 0) {
    const emptyLedger: AdminCommissionLedgerRowDto[] = [];
    return {
      ledger: emptyLedger,
      stats: computeStatsFromLedger(emptyLedger, ratePercent),
      totalEntries: 0,
      usingMockLedger: false,
    };
  }

  const ledger: AdminCommissionLedgerRowDto[] = payments.map((payment) => {
    const clientName =
      payment.booking.clientProfile.companyName ??
      payment.booking.clientProfile.contactName;
    const hasOpenDispute = Boolean(
      payment.booking.dispute &&
        !["resolved", "closed"].includes(payment.booking.dispute.status),
    );

    return {
      id: payment.id,
      missionId: formatMissionDisplayId(payment.booking.job.id),
      missionTitle: payment.booking.job.title,
      pilotName: payment.booking.pilotProfile.displayName,
      clientName,
      amountGross: payment.amountGross,
      amountNet: payment.amountNet,
      commissionAmount:
        payment.commission?.amount ??
        commissionAmount(payment.amountGross, commissionRate),
      currency: payment.currency,
      ratePercent: payment.commission
        ? Math.round(payment.commission.rate * 100)
        : ratePercent,
      status: mapLedgerStatus({
        provider: payment.provider,
        paymentStatus: payment.status,
        commissionStatus: payment.commission?.status ?? null,
        bookingStatus: payment.booking.status,
        hasOpenDispute,
      }),
      provider: payment.provider,
      paymentStatus: payment.status,
      releaseNote: payment.releaseNote,
      payoutRequestedAt: payment.payoutRequestedAt?.toISOString() ?? null,
      createdAt: payment.createdAt.toISOString(),
    };
  });

  const stats = computeStatsFromLedger(ledger, ratePercent);
  return {
    ledger,
    stats,
    totalEntries: ledger.length,
    usingMockLedger: false,
  };
}

function computeStatsFromLedger(
  ledger: AdminCommissionLedgerRowDto[],
  ratePercent: number,
): AdminCommissionStatsDto {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const prevMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
  const currency = ledger[0]?.currency ?? "USD";

  const commissionMtd = ledger
    .filter((row) => new Date(row.createdAt) >= monthStart)
    .reduce((sum, row) => sum + row.commissionAmount, 0);

  const commissionPrevMtd = ledger
    .filter((row) => {
      const date = new Date(row.createdAt);
      return date >= prevMonthStart && date < monthStart;
    })
    .reduce((sum, row) => sum + row.commissionAmount, 0);

  // PENDING = release-eligible escrow; sum pilot net (what Run Payouts pays).
  const pendingRows = ledger.filter((row) => row.status === "PENDING");
  const pendingPayouts = pendingRows.reduce(
    (sum, row) => sum + (row.amountNet ?? row.commissionAmount),
    0,
  );

  const settled30d = ledger
    .filter(
      (row) =>
        row.status === "SETTLED" && new Date(row.createdAt) >= thirtyDaysAgo,
    )
    .reduce((sum, row) => sum + row.commissionAmount, 0);

  const settledPrev30d = ledger
    .filter((row) => {
      const date = new Date(row.createdAt);
      return (
        row.status === "SETTLED" &&
        date >= sixtyDaysAgo &&
        date < thirtyDaysAgo
      );
    })
    .reduce((sum, row) => sum + row.commissionAmount, 0);

  return {
    commissionMtd,
    commissionMtdSubtext: growthSubtext(commissionMtd, commissionPrevMtd),
    commissionRatePercent: ratePercent,
    commissionRateSubtext: "from platform configuration",
    pendingPayouts,
    pendingPayoutsSubtext:
      pendingRows.length === 0
        ? "0 releasable (Stripe held + completed)"
        : `${pendingRows.length} mission${
            pendingRows.length === 1 ? "" : "s"
          } ready to release`,
    releaseEligibleCount: pendingRows.length,
    settled30d,
    settled30dSubtext: growthSubtext(settled30d, settledPrev30d),
    currency,
    usingMockGrowth: ledger.length < 2,
  };
}
