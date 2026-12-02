import type { Commission, Payment } from "@/generated/prisma/client";
import { getEffectiveCommissionRateForPilot } from "@/lib/admin/pilot-rates";
import { calculateCommission } from "@/lib/commission/constants";
import { parseBillingAddress } from "@/lib/client/profile";
import { parseClientProfilePreferences } from "@/lib/client/preferences";
import { prisma } from "@/lib/db";
import { invoiceLabelForPaymentId } from "@/lib/payments/invoice-number";
import type {
  CommissionDto,
  CommissionStatus,
  PaymentDto,
  PaymentInvoiceDto,
  PaymentListItemDto,
  PaymentStatus,
} from "@/types/payment";

export function toCommissionDto(commission: Commission): CommissionDto {
  return {
    id: commission.id,
    bookingId: commission.bookingId,
    paymentId: commission.paymentId,
    rate: commission.rate,
    amount: commission.amount,
    currency: commission.currency,
    status: commission.status as CommissionStatus,
    calculatedAt: commission.calculatedAt.toISOString(),
  };
}

export function toPaymentDto(
  payment: Payment & { commission?: Commission | null },
): PaymentDto {
  return {
    id: payment.id,
    bookingId: payment.bookingId,
    payerUserId: payment.payerUserId,
    payeeUserId: payment.payeeUserId,
    amountGross: payment.amountGross,
    amountNet: payment.amountNet,
    serviceFeeAmount: payment.serviceFeeAmount,
    currency: payment.currency,
    provider: payment.provider,
    status: payment.status as PaymentStatus,
    createdAt: payment.createdAt.toISOString(),
    commission: payment.commission ? toCommissionDto(payment.commission) : null,
  };
}

const paymentListInclude = {
  commission: true,
  booking: {
    select: {
      id: true,
      job: { select: { id: true, title: true } },
      pilotProfile: { select: { displayName: true } },
      clientProfile: { select: { contactName: true, companyName: true } },
    },
  },
} as const;

function toListItem(
  payment: Payment & {
    commission: Commission | null;
    booking: {
      id: string;
      job: { id: string; title: string };
      pilotProfile: { displayName: string };
      clientProfile: { contactName: string; companyName: string | null };
    };
  },
  viewerRole: "client" | "pilot",
): PaymentListItemDto {
  const counterpartyLabel =
    viewerRole === "client"
      ? payment.booking.pilotProfile.displayName
      : (payment.booking.clientProfile.companyName ??
        payment.booking.clientProfile.contactName);

  return {
    ...toPaymentDto(payment),
    booking: {
      id: payment.booking.id,
      job: payment.booking.job,
    },
    counterpartyLabel,
    invoiceLabel: invoiceLabelForPaymentId(payment.id),
    providerPaymentId: payment.providerPaymentId,
  };
}

export async function recordPaymentForCompletedBooking(bookingId: string) {
  const existing = await prisma.payment.findUnique({
    where: { bookingId },
  });
  if (existing) {
    if (existing.provider === "stripe" && existing.status === "held") {
      try {
        // Keep funds held until pilot requests + admin Run Payouts (or day-14 timer).
        const { notifyPilotHeldEscrowReady } = await import("@/lib/stripe/escrow");
        await notifyPilotHeldEscrowReady(bookingId);
      } catch (err) {
        console.error("[payments] held-escrow notify failed:", err);
      }
    }
    return existing;
  }

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      clientProfile: { select: { userId: true } },
      pilotProfile: { select: { id: true, userId: true } },
    },
  });

  if (!booking || booking.status !== "completed") {
    return null;
  }

  const rate =
    booking.commissionRate ??
    (await getEffectiveCommissionRateForPilot(booking.pilotProfile.id));
  const { amount, amountNet } = calculateCommission(booking.agreedAmount, rate);

  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        bookingId: booking.id,
        payerUserId: booking.clientProfile.userId,
        payeeUserId: booking.pilotProfile.userId,
        amountGross: booking.agreedAmount,
        amountNet,
        currency: booking.currency,
        provider: "internal",
        status: "succeeded",
      },
    });

    // Internal ledger rows are already "settled" — no Stripe escrow to release.
    await tx.commission.create({
      data: {
        bookingId: booking.id,
        paymentId: payment.id,
        rate,
        amount,
        currency: booking.currency,
        status: "collected",
      },
    });

    return payment;
  });
}

/** Build a full invoice payload for PDF download (client payer only). */
export async function getInvoiceForClientPayment(
  userId: string,
  paymentId: string,
): Promise<PaymentInvoiceDto | null> {
  const payment = await prisma.payment.findFirst({
    where: { id: paymentId, payerUserId: userId },
    include: {
      commission: true,
      booking: {
        select: {
          id: true,
          job: { select: { id: true, title: true } },
          pilotProfile: {
            select: {
              displayName: true,
              user: { select: { email: true } },
            },
          },
          clientProfile: {
            select: {
              contactName: true,
              companyName: true,
              billingAddress: true,
              preferencesJson: true,
              user: { select: { email: true } },
            },
          },
        },
      },
    },
  });
  if (!payment) return null;

  if (payment.status === "pending" || payment.status === "failed") {
    return null;
  }

  const prefs = parseClientProfilePreferences(
    payment.booking.clientProfile.preferencesJson,
  );
  const billing = parseBillingAddress(
    payment.booking.clientProfile.billingAddress,
  );
  const addressLines: string[] = [];
  if (billing) {
    if (billing.line1) addressLines.push(billing.line1);
    const cityLine = [billing.city, billing.region, billing.postalCode]
      .filter(Boolean)
      .join(", ");
    if (cityLine) addressLines.push(cityLine);
    if (billing.country) addressLines.push(billing.country);
  }

  const listItem = toListItem(
    {
      ...payment,
      booking: {
        id: payment.booking.id,
        job: payment.booking.job,
        pilotProfile: {
          displayName: payment.booking.pilotProfile.displayName,
        },
        clientProfile: {
          contactName: payment.booking.clientProfile.contactName,
          companyName: payment.booking.clientProfile.companyName,
        },
      },
    },
    "client",
  );

  const pilotLabel =
    payment.booking.pilotProfile.displayName?.trim() ||
    payment.booking.pilotProfile.user.email?.trim() ||
    "Pilot";

  return {
    ...listItem,
    pilotLabel,
    billTo: {
      name:
        prefs.legalName?.trim() ||
        payment.booking.clientProfile.contactName ||
        "Client",
      company: payment.booking.clientProfile.companyName,
      email: payment.booking.clientProfile.user.email,
      taxId: prefs.taxId?.trim() || null,
      addressLines,
    },
  };
}

export async function getPaymentForBooking(bookingId: string) {
  const payment = await prisma.payment.findUnique({
    where: { bookingId },
    include: { commission: true },
  });
  return payment ? toPaymentDto(payment) : null;
}

export async function listPaymentsForClientUser(userId: string) {
  const payments = await prisma.payment.findMany({
    where: { payerUserId: userId },
    include: paymentListInclude,
    orderBy: { createdAt: "desc" },
  });
  return payments.map((p) => toListItem(p, "client"));
}

export async function listPaymentsForPilotUser(userId: string) {
  const payments = await prisma.payment.findMany({
    where: { payeeUserId: userId },
    include: paymentListInclude,
    orderBy: { createdAt: "desc" },
  });
  return payments.map((p) => toListItem(p, "pilot"));
}
