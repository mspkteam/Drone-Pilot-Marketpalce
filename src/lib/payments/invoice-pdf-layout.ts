import fs from "node:fs";
import path from "node:path";
import type PDFKit from "pdfkit";
import {
  getInvoicePlatformProfile,
  type InvoicePlatformProfile,
} from "@/lib/payments/invoice-branding";

export const INVOICE_GOLD = "#b8962e";
export const INVOICE_INK = "#141414";
export const INVOICE_MUTED = "#5c5c5c";
export const INVOICE_RULE = "#d6d3d1";
export const INVOICE_LEFT = 56;
export const INVOICE_RIGHT = 556;
export const INVOICE_VALUE_X = 400;
export const INVOICE_VALUE_W = 140;

const LOGO_CANDIDATES = [
  "public/marketing/logo.png",
  "public/marketing/logo-email.png",
  "public/marketing/logo-footer.png",
];

function resolveLogoPath(): string | null {
  for (const relative of LOGO_CANDIDATES) {
    const absolute = path.join(process.cwd(), relative);
    if (fs.existsSync(absolute)) return absolute;
  }
  return null;
}

export function formatInvoiceMoney(amount: number, currency: string): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const code = currency?.trim() || "USD";
  return `${code} ${safe.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Draws branded RAS header (logo + Remote Air Services identity). */
export function drawInvoiceHeader(
  doc: PDFKit.PDFDocument,
  options: {
    documentTitle: string;
    platform?: InvoicePlatformProfile;
  },
): InvoicePlatformProfile {
  const platform = options.platform ?? getInvoicePlatformProfile();
  const left = INVOICE_LEFT;
  const right = INVOICE_RIGHT;
  const startY = doc.y;

  const logoPath = resolveLogoPath();
  let textX = left;
  if (logoPath) {
    try {
      doc.image(logoPath, left, startY, { height: 42, fit: [120, 42] });
      textX = left + 132;
    } catch {
      textX = left;
    }
  }

  doc
    .font("Helvetica-Bold")
    .fontSize(18)
    .fillColor(INVOICE_INK)
    .text(platform.legalName, textX, startY + 4, {
      width: right - textX,
    });
  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor(INVOICE_GOLD)
    .text(options.documentTitle, textX, doc.y + 2, {
      width: right - textX,
    });

  doc.y = Math.max(doc.y, startY + 48) + 6;

  for (const line of platform.addressLines) {
    doc.font("Helvetica").fontSize(9).fillColor(INVOICE_MUTED).text(line, left);
  }
  if (platform.taxId) {
    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor(INVOICE_MUTED)
      .text(`Tax ID: ${platform.taxId}`, left);
  }
  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor(INVOICE_MUTED)
    .text(`Support: ${platform.supportEmail}`, left);

  doc.moveDown(0.55);
  doc
    .moveTo(left, doc.y)
    .lineTo(right, doc.y)
    .lineWidth(1.25)
    .strokeColor(INVOICE_GOLD)
    .stroke();
  doc
    .moveTo(left, doc.y + 3)
    .lineTo(right, doc.y + 3)
    .lineWidth(0.5)
    .strokeColor(INVOICE_RULE)
    .stroke();
  doc.moveDown(0.85);

  return platform;
}

export function drawInvoiceFooter(
  doc: PDFKit.PDFDocument,
  platform: InvoicePlatformProfile,
  note: string,
  y?: number,
): void {
  const top = y ?? doc.y + 8;
  doc
    .font("Helvetica")
    .fontSize(8)
    .fillColor(INVOICE_MUTED)
    .text(note, INVOICE_LEFT, top, { width: 480 });
  doc
    .font("Helvetica-Bold")
    .fontSize(8)
    .fillColor(INVOICE_GOLD)
    .text(platform.legalName, INVOICE_LEFT, doc.y + 10, { width: 480 });
}
