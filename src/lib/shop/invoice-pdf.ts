import PDFDocument from "pdfkit";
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
import { invoiceLabelForShopOrderId } from "@/lib/shop/invoice-number";
import type { UniformOrderDto } from "@/types/shop";

export type UniformOrderInvoiceInput = UniformOrderDto & {
  buyerEmail?: string | null;
  buyerDisplayName?: string | null;
};

export function shopOrderInvoiceIsPayable(
  order: Pick<UniformOrderDto, "paymentStatus">,
): boolean {
  return order.paymentStatus === "paid";
}

/** Branded invoice/receipt PDF for a paid Uniform Shop order. */
export function renderUniformOrderInvoicePdf(
  order: UniformOrderInvoiceInput,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const invoiceLabel = invoiceLabelForShopOrderId(order.id);
    const doc = new PDFDocument({
      size: "LETTER",
      margins: { top: 48, bottom: 56, left: INVOICE_LEFT, right: 56 },
      info: {
        Title: invoiceLabel,
        Author: "Remote Air Services",
        Subject: "Uniform Shop invoice",
      },
    });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const platform = drawInvoiceHeader(doc, {
      documentTitle: "UNIFORM SHOP INVOICE",
    });

    const dateSource = order.paidAt ?? order.placedAt;
    const date = new Date(dateSource).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    const billName =
      order.buyerDisplayName?.trim() ||
      order.shippingName?.trim() ||
      "Pilot";
    const money = (amount: number) =>
      formatInvoiceMoney(amount, order.currency);

    doc
      .font("Helvetica-Bold")
      .fontSize(12)
      .fillColor(INVOICE_INK)
      .text(invoiceLabel, INVOICE_LEFT);
    doc.font("Helvetica").fontSize(10).fillColor(INVOICE_MUTED);
    doc.text(`Order: ${order.orderNumber}`, INVOICE_LEFT);
    doc.text(`Invoice date: ${date}`, INVOICE_LEFT);
    doc.text(`Order status: ${order.status}`, INVOICE_LEFT);
    doc.text(`Payment status: ${order.paymentStatus}`, INVOICE_LEFT);
    doc.moveDown();

    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor(INVOICE_INK)
      .text("Bill to", INVOICE_LEFT);
    doc.font("Helvetica").fontSize(10).fillColor(INVOICE_MUTED);
    doc.text(billName, INVOICE_LEFT);
    if (order.buyerEmail) doc.text(order.buyerEmail, INVOICE_LEFT);
    doc.moveDown();

    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor(INVOICE_INK)
      .text("Ship to", INVOICE_LEFT);
    doc.font("Helvetica").fontSize(10).fillColor(INVOICE_MUTED);
    doc.text(order.shippingName, INVOICE_LEFT);
    doc.text(order.shippingLine1, INVOICE_LEFT);
    if (order.shippingLine2) doc.text(order.shippingLine2, INVOICE_LEFT);
    doc.text(
      `${order.shippingCity}${order.shippingRegion ? `, ${order.shippingRegion}` : ""} ${order.shippingPostal}`,
      INVOICE_LEFT,
    );
    doc.text(order.shippingCountry, INVOICE_LEFT);
    doc.moveDown();

    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor(INVOICE_INK)
      .text("Items", INVOICE_LEFT);
    doc.moveDown(0.3);

    let y = doc.y;
    for (const item of order.items) {
      const label = `${item.productName} (${item.variantLabel}) × ${item.quantity}`;
      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor(INVOICE_MUTED)
        .text(label, INVOICE_LEFT, y, { width: 320 });
      const textHeight = doc.heightOfString(label, { width: 320 });
      doc.text(money(item.lineTotal), INVOICE_VALUE_X, y, {
        width: INVOICE_VALUE_W,
        align: "right",
      });
      y += Math.max(16, textHeight + 4);
    }
    doc.y = y + 8;

    doc
      .moveTo(INVOICE_LEFT, doc.y)
      .lineTo(INVOICE_RIGHT, doc.y)
      .strokeColor(INVOICE_RULE)
      .stroke();
    doc.moveDown(0.6);

    const subY = doc.y;
    doc.font("Helvetica").fontSize(10).fillColor(INVOICE_MUTED);
    doc.text("Subtotal", INVOICE_LEFT, subY);
    doc.text(money(order.subtotal), INVOICE_VALUE_X, subY, {
      width: INVOICE_VALUE_W,
      align: "right",
    });

    let nextY = subY + 16;
    if (order.discountAmount > 0) {
      const label = order.discountCode
        ? `Discount (${order.discountCode})`
        : "Discount";
      doc.text(label, INVOICE_LEFT, nextY);
      doc.text(`−${money(order.discountAmount)}`, INVOICE_VALUE_X, nextY, {
        width: INVOICE_VALUE_W,
        align: "right",
      });
      nextY += 16;
    }

    doc.text("Shipping", INVOICE_LEFT, nextY);
    doc.text(money(order.shippingAmount), INVOICE_VALUE_X, nextY, {
      width: INVOICE_VALUE_W,
      align: "right",
    });

    const totalY = nextY + 22;
    doc
      .font("Helvetica-Bold")
      .fontSize(12)
      .fillColor(INVOICE_INK)
      .text("Total paid", INVOICE_LEFT, totalY);
    doc.text(money(order.total), INVOICE_VALUE_X, totalY, {
      width: INVOICE_VALUE_W,
      align: "right",
    });

    drawInvoiceFooter(
      doc,
      platform,
      `This receipt is generated by ${platform.legalName} for your Uniform Shop purchase. Questions: ${platform.supportEmail}`,
      totalY + 28,
    );

    doc.end();
  });
}
