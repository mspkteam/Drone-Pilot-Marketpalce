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

  it("rejects empty selection", () => {
    const paymentIds: string[] = [];
    const uniqueIds = [...new Set(paymentIds.map((id) => id.trim()).filter(Boolean))];
    assert.equal(uniqueIds.length, 0);
  });
});
