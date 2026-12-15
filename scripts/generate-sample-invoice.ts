/**
 * Writes a branded sample job payment invoice for client review.
 * Usage: npx tsx scripts/generate-sample-invoice.ts
 */
import fs from "fs/promises";
import path from "path";
import { renderPaymentInvoicePdf } from "../src/lib/payments/invoice-pdf";
import type { PaymentInvoiceDto } from "../src/types/payment";

const sample: PaymentInvoiceDto = {
  id: "pay_sample",
  bookingId: "book_sample",
  payerUserId: "payer",
  payeeUserId: "payee",
  amountGross: 2500,
  amountNet: 2125,
  serviceFeeAmount: 150,
  currency: "USD",
  provider: "stripe",
  status: "succeeded",
  createdAt: new Date("2026-12-15T00:00:00Z").toISOString(),
  commission: {
    id: "comm_sample",
    bookingId: "book_sample",
    paymentId: "pay_sample",
    rate: 0.15,
    amount: 375,
    currency: "USD",
    status: "collected",
    calculatedAt: new Date("2026-12-15T00:00:00Z").toISOString(),
  },
  booking: {
    id: "book_sample",
    job: { id: "job_sample", title: "Warehouse roof inspection" },
  },
  counterpartyLabel: "Pilot",
  invoiceLabel: "INV-SAMPLE-RAS",
  providerPaymentId: "pi_sample",
  pilotLabel: "Jordan Captain",
  billTo: {
    name: "Alex Client",
    company: "Northwind Logistics",
    email: "alex@example.com",
    taxId: null,
    addressLines: ["100 Commerce Way", "Denver, CO 80202", "United States"],
  },
};

async function main() {
  const outDir = path.join(process.cwd(), "docs", "samples");
  await fs.mkdir(outDir, { recursive: true });
  const outPath = path.join(outDir, "remote-air-service-sample-invoice.pdf");
  const pdf = await renderPaymentInvoicePdf(sample);
  await fs.writeFile(outPath, pdf);
  console.log(`Wrote ${outPath} (${pdf.byteLength} bytes)`);
}

void main();
