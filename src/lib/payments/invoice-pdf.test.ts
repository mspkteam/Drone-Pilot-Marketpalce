import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  renderPaymentInvoicePdf,
  resolveCommissionLine,
} from "@/lib/payments/invoice-pdf";
import type { PaymentInvoiceDto } from "@/types/payment";

function sampleInvoice(
  overrides: Partial<PaymentInvoiceDto> = {},
): PaymentInvoiceDto {
  return {
    id: "pay_test",
    bookingId: "book_test",
    payerUserId: "payer",
    payeeUserId: "payee",
    amountGross: 2000,
    amountNet: 1700,
    serviceFeeAmount: 120,
    currency: "USD",
    provider: "stripe",
    status: "succeeded",
    createdAt: new Date("2026-12-02T00:00:00Z").toISOString(),
    commission: {
      id: "comm_test",
      bookingId: "book_test",
      paymentId: "pay_test",
      rate: 0.15,
      amount: 300,
      currency: "USD",
      status: "collected",
      calculatedAt: new Date("2026-12-02T00:00:00Z").toISOString(),
    },
    booking: {
      id: "book_test",
      job: { id: "job_test", title: "Agricultural Survey mission" },
    },
    counterpartyLabel: "Pilot",
    invoiceLabel: "INV-TESTCOMM",
    providerPaymentId: "pi_test",
    pilotLabel: "",
    billTo: {
      name: "Hina Haroon",
      company: "Morosoft Technologies",
      email: "client@example.com",
      taxId: null,
      addressLines: [],
    },
    ...overrides,
  };
}

describe("invoice commission line", () => {
  it("uses the commission row amount when present", () => {
    const line = resolveCommissionLine(sampleInvoice());
    assert.deepEqual(line, { amount: 300, rate: 0.15 });
  });

  it("derives commission from gross-net when amount is missing", () => {
    const line = resolveCommissionLine(
      sampleInvoice({
        commission: {
          id: "comm_test",
          bookingId: "book_test",
          paymentId: "pay_test",
          rate: 0.15,
          amount: Number.NaN,
          currency: "USD",
          status: "collected",
          calculatedAt: new Date("2026-12-02T00:00:00Z").toISOString(),
        },
      }),
    );
    assert.deepEqual(line, { amount: 300, rate: 0.15 });
  });
});

describe("renderPaymentInvoicePdf", () => {
  it("renders a branded PDF buffer with metadata", async () => {
    const pdf = await renderPaymentInvoicePdf(sampleInvoice());
    assert.ok(pdf.byteLength > 500);
    const raw = pdf.toString("latin1");
    assert.match(raw, /Drone Pilot Platform/);
    assert.match(raw, /INV-TESTCOMM/);
  });
});
