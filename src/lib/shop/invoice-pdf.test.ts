import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  renderUniformOrderInvoicePdf,
  shopOrderInvoiceIsPayable,
} from "@/lib/shop/invoice-pdf";
import type { UniformOrderDto } from "@/types/shop";

function sampleOrder(
  overrides: Partial<UniformOrderDto> = {},
): UniformOrderDto {
  return {
    id: "ord_test_shop_invoice_01",
    orderNumber: "UNI-1001",
    userId: "user-1",
    status: "paid",
    paymentStatus: "paid",
    currency: "USD",
    subtotal: 80,
    shippingAmount: 10,
    total: 90,
    shippingName: "Demo Pilot",
    shippingLine1: "100 Flight Deck",
    shippingLine2: null,
    shippingCity: "Austin",
    shippingRegion: "TX",
    shippingPostal: "78701",
    shippingCountry: "United States",
    shippingPhone: null,
    notes: null,
    discountCode: null,
    discountAmount: 0,
    placedAt: new Date("2026-01-15T12:00:00.000Z").toISOString(),
    paidAt: new Date("2026-01-15T12:05:00.000Z").toISOString(),
    shippedAt: null,
    deliveredAt: null,
    cancelledAt: null,
    items: [
      {
        id: "item-1",
        variantId: "var-1",
        productName: "Captain Polo",
        variantLabel: "M / Black",
        sku: "POLO-M-BLK",
        unitPrice: 80,
        quantity: 1,
        lineTotal: 80,
      },
    ],
    ...overrides,
  };
}

describe("shop invoice PDF", () => {
  it("only allows paid orders", () => {
    assert.equal(shopOrderInvoiceIsPayable(sampleOrder()), true);
    assert.equal(
      shopOrderInvoiceIsPayable(
        sampleOrder({ paymentStatus: "pending", status: "pending_payment" }),
      ),
      false,
    );
  });

  it("renders a PDF buffer with content", async () => {
    const pdf = await renderUniformOrderInvoicePdf({
      ...sampleOrder(),
      buyerEmail: "pilot@example.com",
    });
    assert.ok(Buffer.isBuffer(pdf));
    assert.ok(pdf.length > 500);
    assert.equal(pdf.subarray(0, 4).toString("utf8"), "%PDF");
  });
});
