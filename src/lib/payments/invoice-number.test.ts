import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { invoiceLabelForPaymentId } from "@/lib/payments/invoice-number";

describe("invoiceLabelForPaymentId", () => {
  it("returns a stable INV label from the payment id suffix", () => {
    const a = invoiceLabelForPaymentId("clxyzabcdefghijklmnop");
    const b = invoiceLabelForPaymentId("clxyzabcdefghijklmnop");
    assert.equal(a, b);
    assert.match(a, /^INV-[A-Z0-9]{8}$/);
  });

  it("does not depend on list index", () => {
    const first = invoiceLabelForPaymentId("pay_one_aaaaaaaa");
    const second = invoiceLabelForPaymentId("pay_two_bbbbbbbb");
    assert.notEqual(first, second);
  });
});
