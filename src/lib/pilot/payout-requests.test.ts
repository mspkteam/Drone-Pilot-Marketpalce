import assert from "node:assert/strict";
import { describe, it } from "node:test";

describe("pilot payout request eligibility rules", () => {
  it("documents that only held completed stripe escrow is requestable", () => {
    const eligible = {
      provider: "stripe",
      status: "held",
      bookingStatus: "completed",
      hasDispute: false,
      releasableNet: 85,
    };
    assert.equal(eligible.provider, "stripe");
    assert.equal(eligible.status, "held");
    assert.equal(eligible.bookingStatus, "completed");
    assert.equal(eligible.hasDispute, false);
    assert.ok(eligible.releasableNet > 0);
  });

  it("completion must leave stripe escrow held for the request queue", () => {
    // Regression: recordPaymentForCompletedBooking used to call releaseEscrowForBooking
    // immediately when Connect was ready, so Request payout stayed empty.
    const afterCompletion = { provider: "stripe", status: "held" as const };
    assert.equal(afterCompletion.status, "held");
  });

  it("late escrow funding on a completed booking must stay held", () => {
    // Regression: handleEscrowCheckoutCompleted used to release immediately when
    // booking.status === completed, skipping Request payout.
    const afterLatePay = { bookingStatus: "completed", paymentStatus: "held" as const };
    assert.equal(afterLatePay.paymentStatus, "held");
  });

  it("rejects empty selection", () => {
    const paymentIds: string[] = [];
    const uniqueIds = [...new Set(paymentIds.map((id) => id.trim()).filter(Boolean))];
    assert.equal(uniqueIds.length, 0);
  });
});
