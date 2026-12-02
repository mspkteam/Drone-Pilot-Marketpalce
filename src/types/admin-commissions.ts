export type CommissionLedgerStatus = "SETTLED" | "PENDING" | "HELD";

export type AdminCommissionLedgerRowDto = {
  id: string;
  missionId: string;
  missionTitle: string;
  pilotName: string;
  clientName: string;
  amountGross: number;
  /** Pilot net — used for PENDING payout totals. */
  amountNet?: number;
  commissionAmount: number;
  currency: string;
  ratePercent: number;
  status: CommissionLedgerStatus;
  provider?: string;
  paymentStatus?: string;
  releaseNote?: string | null;
  /** ISO timestamp when the pilot requested admin release. */
  payoutRequestedAt?: string | null;
  createdAt: string;
};

export type AdminCommissionStatsDto = {
  commissionMtd: number;
  commissionMtdSubtext: string;
  commissionRatePercent: number;
  commissionRateSubtext: string;
  pendingPayouts: number;
  pendingPayoutsSubtext: string;
  /** Count of Stripe held + completed bookings (Run Payouts eligible). */
  releaseEligibleCount?: number;
  settled30d: number;
  settled30dSubtext: string;
  currency: string;
  usingMockGrowth: boolean;
};

export type AdminCommissionsResponseDto = {
  ledger: AdminCommissionLedgerRowDto[];
  stats: AdminCommissionStatsDto;
  totalEntries: number;
  usingMockLedger: boolean;
};
