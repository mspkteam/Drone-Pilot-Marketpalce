import PDFDocument from "pdfkit";
import {
  calculateCommission,
  DEFAULT_COMMISSION_RATE,
} from "@/lib/commission/constants";
import { getInvoicePlatformProfile } from "@/lib/payments/invoice-branding";
import type { PaymentInvoiceDto } from "@/types/payment";

const GOLD = "#b8962e";
const INK = "#141414";
const MUTED = "#5c5c5c";
const RULE = "#d6d3d1";
const LEFT = 56;
const RIGHT = 556;
const VALUE_X = 400;
const VALUE_W = 140;

function money(amount: number, currency: string) {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${currency} ${safe.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Resolve printable commission even when the Commission row is incomplete. */
export function resolveCommissionLine(invoice: PaymentInvoiceDto): {
  amount: number;
  rate: number;
} | null {
  const gross = Number(invoice.amountGross) || 0;
  const net = Number(invoice.amountNet) || 0;
  const fromPayment = Math.max(0, Math.round((gross - net) * 100) / 100);

  if (invoice.commission) {
    const rate =
      Number.isFinite(invoice.commission.rate) && invoice.commission.rate > 0
        ? invoice.commission.rate
        : DEFAULT_COMMISSION_RATE;
    const amount =
      Number.isFinite(invoice.commission.amount) && invoice.commission.amount > 0
        ? invoice.commission.amount
        : fromPayment > 0
          ? fromPayment
          : calculateCommission(gross, rate).amount;
    return { amount, rate };
  }

  if (fromPayment > 0) {
    const rate = gross > 0 ? fromPayment / gross : DEFAULT_COMMISSION_RATE;
    return { amount: fromPayment, rate };
  }

  return null;
}

/** Branded invoice/receipt PDF for a client payment. */
export function renderPaymentInvoicePdf(
  invoice: PaymentInvoiceDto,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const platform = getInvoicePlatformProfile();
    const doc = new PDFDocument({
      size: "LETTER",
      margins: { top: 48, bottom: 48, left: LEFT, right: 56 },
      info: {
        Title: invoice.invoiceLabel,
        Author: platform.legalName,
        Subject: "Job payment invoice",
      },
    });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const total = invoice.amountGross + (invoice.serviceFeeAmount ?? 0);
    const date = new Date(invoice.createdAt).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    const pilotLabel = invoice.pilotLabel?.trim() || "Pilot";
    const commission = resolveCommissionLine(invoice);

    // Header
    doc.font("Helvetica-Bold").fontSize(20).fillColor(INK).text(platform.legalName, LEFT);
    doc.font("Helvetica").fontSize(10).fillColor(GOLD).text("INVOICE / PAYMENT RECEIPT", LEFT);
    doc.moveDown(0.4);
    for (const line of platform.addressLines) {
      doc.font("Helvetica").fontSize(9).fillColor(MUTED).text(line, LEFT);
    }
    if (platform.taxId) {
      doc.font("Helvetica").fontSize(9).fillColor(MUTED).text(`Tax ID: ${platform.taxId}`, LEFT);
    }
    doc.text(`Support: ${platform.supportEmail}`, LEFT);

    doc.moveDown(0.8);
    doc.moveTo(LEFT, doc.y).lineTo(RIGHT, doc.y).strokeColor(RULE).stroke();
    doc.moveDown(0.8);

    // Meta
    doc.font("Helvetica-Bold").fontSize(12).fillColor(INK).text(invoice.invoiceLabel, LEFT);
    doc.font("Helvetica").fontSize(10).fillColor(MUTED);
    doc.text(`Invoice date: ${date}`, LEFT);
    doc.text(`Status: ${invoice.status}`, LEFT);
    doc.text(`Payment method: ${invoice.provider}`, LEFT);
    if (invoice.providerPaymentId) {
      doc.text(`Reference: ${invoice.providerPaymentId}`, LEFT);
    }
    doc.moveDown();

    // Bill to
    doc.font("Helvetica-Bold").fontSize(11).fillColor(INK).text("Bill to", LEFT);
    doc.font("Helvetica").fontSize(10).fillColor(MUTED);
    doc.text(invoice.billTo.name, LEFT);
    if (invoice.billTo.company && invoice.billTo.company !== invoice.billTo.name) {
      doc.text(invoice.billTo.company, LEFT);
    }
    if (invoice.billTo.email) doc.text(invoice.billTo.email, LEFT);
    for (const line of invoice.billTo.addressLines) {
      doc.text(line, LEFT);
    }
    if (invoice.billTo.taxId) {
      doc.text(`Tax ID: ${invoice.billTo.taxId}`, LEFT);
    }
    doc.moveDown();

    // Project
    doc.font("Helvetica-Bold").fontSize(11).fillColor(INK).text("Project", LEFT);
    doc.font("Helvetica").fontSize(10).fillColor(MUTED);
    doc.text(invoice.booking.job.title, LEFT);
    doc.text(`Pilot: ${pilotLabel}`, LEFT);
    doc.text(`Booking: ${invoice.booking.id}`, LEFT);
    doc.moveDown();

    // Amounts — always pass x so PDFKit does not continue from a right-aligned cursor
    doc.font("Helvetica-Bold").fontSize(11).fillColor(INK).text("Amounts", LEFT);
    doc.moveDown(0.3);

    const rowY = doc.y;
    doc.font("Helvetica").fontSize(10).fillColor(MUTED);
    doc.text("Job amount", LEFT, rowY);
    doc.text(money(invoice.amountGross, invoice.currency), VALUE_X, rowY, {
      width: VALUE_W,
      align: "right",
    });

    const feeY = rowY + 16;
    doc.text("Client service fee (6%)", LEFT, feeY);
    doc.text(
      money(invoice.serviceFeeAmount ?? 0, invoice.currency),
      VALUE_X,
      feeY,
      { width: VALUE_W, align: "right" },
    );

    const ruleY = feeY + 22;
    doc.moveTo(LEFT, ruleY).lineTo(RIGHT, ruleY).strokeColor(RULE).stroke();

    const totalY = ruleY + 12;
    doc.font("Helvetica-Bold").fontSize(12).fillColor(INK).text("Total charged", LEFT, totalY);
    doc.text(money(total, invoice.currency), VALUE_X, totalY, {
      width: VALUE_W,
      align: "right",
    });

    let nextY = totalY + 28;
    if (commission) {
      const ratePercent = Math.round(commission.rate * 1000) / 10;
      doc.font("Helvetica").fontSize(9).fillColor(MUTED).text(
        `Platform commission retained from pilot payout: ${money(commission.amount, invoice.currency)} at ${ratePercent}%.`,
        LEFT,
        nextY,
        { width: 480 },
      );
      nextY = doc.y + 16;
    }

    doc.font("Helvetica").fontSize(8).fillColor(MUTED).text(
      `This invoice is generated by ${platform.legalName} for your records. Escrowed funds are held until delivery is approved or released per platform terms. Questions: ${platform.supportEmail}`,
      LEFT,
      nextY,
      { width: 480 },
    );

    doc.end();
  });
}
