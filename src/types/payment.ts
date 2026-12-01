export const PAYMENT_STATUSES = [
  "pending",
  "held",
  "held_dispute",
  "processing",
  "succeeded",
  "failed",
  "refunded",
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const COMMISSION_STATUSES = [
  "calculated",
  "invoiced",
  "collected",
  "waived",
] as const;

export type CommissionStatus = (typeof COMMISSION_STATUSES)[number];

export type CommissionDto = {
  id: string;
  bookingId: string;
  paymentId: string | null;
  rate: number;
  amount: number;
  currency: string;
  status: CommissionStatus;
  calculatedAt: string;
};

export type PaymentDto = {
  id: string;
  bookingId: string;
  payerUserId: string;
  payeeUserId: string;
  amountGross: number;
  amountNet: number;
  /** 6% client service fee (Stripe escrow); 0 for internal ledger rows. */
  serviceFeeAmount?: number;
  currency: string;
  provider: string;
  status: PaymentStatus;
  createdAt: string;
  commission: CommissionDto | null;
};

export type PaymentListItemDto = PaymentDto & {
  booking: {
    id: string;
    job: { id: string; title: string };
  };
  counterpartyLabel: string;
  /** Stable invoice number derived from payment id. */
  invoiceLabel: string;
  providerPaymentId?: string | null;
};

export type PaymentInvoiceBillToDto = {
  name: string;
  company: string | null;
  email: string | null;
  taxId: string | null;
  addressLines: string[];
};

export type PaymentInvoiceDto = PaymentListItemDto & {
  pilotLabel: string;
  billTo: PaymentInvoiceBillToDto;
};
