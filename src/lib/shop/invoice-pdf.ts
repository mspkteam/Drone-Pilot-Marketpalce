import PDFDocument from "pdfkit";
import { getInvoicePlatformProfile } from "@/lib/payments/invoice-branding";
import { invoiceLabelForShopOrderId } from "@/lib/shop/invoice-number";
import type { UniformOrderDto } from "@/types/shop";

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
  const code = currency?.trim() || "USD";
  return `${code} ${safe.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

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
    const platform = getInvoicePlatformProfile();
    const invoiceLabel = invoiceLabelForShopOrderId(order.id);
    const doc = new PDFDocument({
      size: "LETTER",
      margins: { top: 48, bottom: 48, left: LEFT, right: 56 },
      info: {
        Title: invoiceLabel,
        Author: platform.legalName,
        Subject: "Uniform Shop invoice",
      },
    });
    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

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

    doc.font("Helvetica-Bold").fontSize(20).fillColor(INK).text(platform.legalName, LEFT);
    doc.font("Helvetica").fontSize(10).fillColor(GOLD).text("UNIFORM SHOP INVOICE", LEFT);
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

    doc.font("Helvetica-Bold").fontSize(12).fillColor(INK).text(invoiceLabel, LEFT);
    doc.font("Helvetica").fontSize(10).fillColor(MUTED);
    doc.text(`Order: ${order.orderNumber}`, LEFT);
    doc.text(`Invoice date: ${date}`, LEFT);
    doc.text(`Order status: ${order.status}`, LEFT);
    doc.text(`Payment status: ${order.paymentStatus}`, LEFT);
    doc.moveDown();

    doc.font("Helvetica-Bold").fontSize(11).fillColor(INK).text("Bill to", LEFT);
    doc.font("Helvetica").fontSize(10).fillColor(MUTED);
    doc.text(billName, LEFT);
    if (order.buyerEmail) doc.text(order.buyerEmail, LEFT);
    doc.moveDown();

    doc.font("Helvetica-Bold").fontSize(11).fillColor(INK).text("Ship to", LEFT);
    doc.font("Helvetica").fontSize(10).fillColor(MUTED);
    doc.text(order.shippingName, LEFT);
    doc.text(order.shippingLine1, LEFT);
    if (order.shippingLine2) doc.text(order.shippingLine2, LEFT);
    doc.text(
      `${order.shippingCity}${order.shippingRegion ? `, ${order.shippingRegion}` : ""} ${order.shippingPostal}`,
      LEFT,
    );
    doc.text(order.shippingCountry, LEFT);
    doc.moveDown();

    doc.font("Helvetica-Bold").fontSize(11).fillColor(INK).text("Items", LEFT);
    doc.moveDown(0.3);

    let y = doc.y;
    for (const item of order.items) {
      const label = `${item.productName} (${item.variantLabel}) × ${item.quantity}`;
      doc.font("Helvetica").fontSize(10).fillColor(MUTED).text(label, LEFT, y, {
        width: 320,
      });
      const textHeight = doc.heightOfString(label, { width: 320 });
      doc.text(money(item.lineTotal, order.currency), VALUE_X, y, {
        width: VALUE_W,
        align: "right",
      });
      y += Math.max(16, textHeight + 4);
    }
    doc.y = y + 8;

    doc.moveTo(LEFT, doc.y).lineTo(RIGHT, doc.y).strokeColor(RULE).stroke();
    doc.moveDown(0.6);

    const subY = doc.y;
    doc.font("Helvetica").fontSize(10).fillColor(MUTED);
    doc.text("Subtotal", LEFT, subY);
    doc.text(money(order.subtotal, order.currency), VALUE_X, subY, {
      width: VALUE_W,
      align: "right",
    });

    let nextY = subY + 16;
    if (order.discountAmount > 0) {
      const label = order.discountCode
        ? `Discount (${order.discountCode})`
        : "Discount";
      doc.text(label, LEFT, nextY);
      doc.text(`−${money(order.discountAmount, order.currency)}`, VALUE_X, nextY, {
        width: VALUE_W,
        align: "right",
      });
      nextY += 16;
    }

    doc.text("Shipping", LEFT, nextY);
    doc.text(money(order.shippingAmount, order.currency), VALUE_X, nextY, {
      width: VALUE_W,
      align: "right",
    });

    const totalY = nextY + 22;
    doc.font("Helvetica-Bold").fontSize(12).fillColor(INK).text("Total paid", LEFT, totalY);
    doc.text(money(order.total, order.currency), VALUE_X, totalY, {
      width: VALUE_W,
      align: "right",
    });

    doc.font("Helvetica").fontSize(8).fillColor(MUTED).text(
      `This receipt is generated by ${platform.legalName} for your Uniform Shop purchase. Questions: ${platform.supportEmail}`,
      LEFT,
      totalY + 28,
      { width: 480 },
    );

    doc.end();
  });
}
