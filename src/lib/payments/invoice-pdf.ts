import PDFDocument from "pdfkit";
import {
  calculateCommission,
  DEFAULT_COMMISSION_RATE,
} from "@/lib/commission/constants";
import {
  drawInvoiceFooter,
  drawInvoiceHeader,
  formatInvoiceMoney,
  INVOICE_INK,
  INVOICE_LEFT,
  INVOICE_MUTED,
  INVOICE_RIGHT,
  INVOICE_RULE,
  INVOICE_VALUE_W,
  INVOICE_VALUE_X,
} from "@/lib/payments/invoice-pdf-layout";
import type { PaymentInvoiceDto } from "@/types/payment";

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
    const doc = new PDFDocument({
      size: "LETTER",
      margins: { top: 48, bottom: 56, left: INVOICE_LEFT, right: 56 },
      info: {
        Title: invoice.invoiceLabel,
        Author: "Remote Air Services",
        Subject: "Job payment invoice",
      },
    });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const platform = drawInvoiceHeader(doc, {
      documentTitle: "INVOICE / PAYMENT RECEIPT",
    });

    const total = invoice.amountGross + (invoice.serviceFeeAmount ?? 0);
    const date = new Date(invoice.createdAt).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    const pilotLabel = invoice.pilotLabel?.trim() || "Pilot";
    const commission = resolveCommissionLine(invoice);
    const money = (amount: number) =>
      formatInvoiceMoney(amount, invoice.currency);

    doc
      .font("Helvetica-Bold")
      .fontSize(12)
      .fillColor(INVOICE_INK)
      .text(invoice.invoiceLabel, INVOICE_LEFT);
    doc.font("Helvetica").fontSize(10).fillColor(INVOICE_MUTED);
    doc.text(`Invoice date: ${date}`, INVOICE_LEFT);
    doc.text(`Status: ${invoice.status}`, INVOICE_LEFT);
    doc.text(`Payment method: ${invoice.provider}`, INVOICE_LEFT);
    if (invoice.providerPaymentId) {
      doc.text(`Reference: ${invoice.providerPaymentId}`, INVOICE_LEFT);
    }
    doc.moveDown();

    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor(INVOICE_INK)
      .text("Bill to", INVOICE_LEFT);
    doc.font("Helvetica").fontSize(10).fillColor(INVOICE_MUTED);
    doc.text(invoice.billTo.name, INVOICE_LEFT);
    if (
      invoice.billTo.company &&
      invoice.billTo.company !== invoice.billTo.name
    ) {
      doc.text(invoice.billTo.company, INVOICE_LEFT);
    }
    if (invoice.billTo.email) doc.text(invoice.billTo.email, INVOICE_LEFT);
    for (const line of invoice.billTo.addressLines) {
      doc.text(line, INVOICE_LEFT);
    }
    if (invoice.billTo.taxId) {
      doc.text(`Tax ID: ${invoice.billTo.taxId}`, INVOICE_LEFT);
    }
    doc.moveDown();

    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor(INVOICE_INK)
      .text("Project", INVOICE_LEFT);
    doc.font("Helvetica").fontSize(10).fillColor(INVOICE_MUTED);
    doc.text(invoice.booking.job.title, INVOICE_LEFT);
    doc.text(`Pilot: ${pilotLabel}`, INVOICE_LEFT);
    doc.text(`Booking: ${invoice.booking.id}`, INVOICE_LEFT);
    doc.moveDown();

    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor(INVOICE_INK)
      .text("Amounts", INVOICE_LEFT);
    doc.moveDown(0.3);

    const rowY = doc.y;
    doc.font("Helvetica").fontSize(10).fillColor(INVOICE_MUTED);
    doc.text("Job amount", INVOICE_LEFT, rowY);
    doc.text(money(invoice.amountGross), INVOICE_VALUE_X, rowY, {
      width: INVOICE_VALUE_W,
      align: "right",
    });

    const feeY = rowY + 16;
    doc.text("Client service fee (6%)", INVOICE_LEFT, feeY);
    doc.text(money(invoice.serviceFeeAmount ?? 0), INVOICE_VALUE_X, feeY, {
      width: INVOICE_VALUE_W,
      align: "right",
    });

    const ruleY = feeY + 22;
    doc
      .moveTo(INVOICE_LEFT, ruleY)
      .lineTo(INVOICE_RIGHT, ruleY)
      .strokeColor(INVOICE_RULE)
      .stroke();

    const totalY = ruleY + 12;
    doc
      .font("Helvetica-Bold")
      .fontSize(12)
      .fillColor(INVOICE_INK)
      .text("Total charged", INVOICE_LEFT, totalY);
    doc.text(money(total), INVOICE_VALUE_X, totalY, {
      width: INVOICE_VALUE_W,
      align: "right",
    });

    let nextY = totalY + 28;
    if (commission) {
      const ratePercent = Math.round(commission.rate * 1000) / 10;
      doc
        .font("Helvetica")
        .fontSize(9)
        .fillColor(INVOICE_MUTED)
        .text(
          `Platform commission retained from pilot payout: ${money(commission.amount)} at ${ratePercent}%.`,
          INVOICE_LEFT,
          nextY,
          { width: 480 },
        );
      nextY = doc.y + 16;
    }

    drawInvoiceFooter(
      doc,
      platform,
      `This invoice is generated by ${platform.legalName} for your records. Escrowed funds are held until delivery is approved or released per platform terms. Questions: ${platform.supportEmail}`,
      nextY,
    );

    doc.end();
  });
}
