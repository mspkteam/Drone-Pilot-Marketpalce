import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { invoiceLabelForShopOrderId } from "@/lib/shop/invoice-number";

describe("shop invoice number", () => {
  it("builds a stable SHOP-INV label from the order id", () => {
    const label = invoiceLabelForShopOrderId("cmxshoporder12345678");
    assert.match(label, /^SHOP-INV-[A-Z0-9]{8}$/);
    assert.equal(invoiceLabelForShopOrderId("cmxshoporder12345678"), label);
  });
});
