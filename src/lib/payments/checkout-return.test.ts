import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  checkoutReturnBanner,
  parseCheckoutReturn,
  paymentStatusLabel,
} from "@/lib/payments/checkout-return";

describe("checkout return helpers", () => {
  it("parses known return query params", () => {
    assert.deepEqual(parseCheckoutReturn("?payment=success"), {
      kind: "payment",
      outcome: "success",
    });
    assert.deepEqual(parseCheckoutReturn("change_order=cancelled"), {
      kind: "change_order",
      outcome: "cancelled",
    });
    assert.equal(parseCheckoutReturn(""), null);
  });

  it("builds banners for success and cancel", () => {
    assert.match(
      checkoutReturnBanner({ kind: "payment", outcome: "success" }),
      /escrow/i,
    );
    assert.match(
      checkoutReturnBanner({ kind: "checkout", outcome: "cancelled" }),
      /cancelled/i,
    );
  });

  it("labels payment statuses for the UI", () => {
    assert.equal(paymentStatusLabel("held"), "In escrow");
    assert.equal(paymentStatusLabel("pending"), "Awaiting payment");
    assert.equal(paymentStatusLabel("held_dispute"), "Held — dispute open");
  });
});
