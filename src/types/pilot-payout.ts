export type PilotPayoutRequestItemDto = {
  paymentId: string;
  bookingId: string;
  jobTitle: string;
  amountNet: number;
  amountGross: number;
  currency: string;
  /** Remaining net after any change-order transfers already sent. */
  releasableNet: number;
  payoutRequestedAt: string | null;
  completedAt: string | null;
  connectReady: boolean;
};

export type PilotPayoutRequestSummaryDto = {
  requestableCount: number;
  requestableTotal: number;
  alreadyRequestedCount: number;
  alreadyRequestedTotal: number;
  currency: string;
  connectReady: boolean;
};

export type PilotPayoutRequestsResponseDto = {
  items: PilotPayoutRequestItemDto[];
  summary: PilotPayoutRequestSummaryDto;
};

export type AdminEligiblePayoutItemDto = {
  paymentId: string;
  bookingId: string;
  missionTitle: string;
  pilotName: string;
  clientName: string;
  amountNet: number;
  releasableNet: number;
  currency: string;
  payoutRequestedAt: string | null;
  completedAt: string | null;
  connectReady: boolean;
  releaseNote: string | null;
};
