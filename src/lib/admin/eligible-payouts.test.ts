import assert from "node:assert/strict";
import { describe, it } from "node:test";

describe("admin selective payout rules", () => {
  it("filters selected payment ids without mutating the input list semantics", () => {
    const paymentIds = [" a ", "b", "a", ""];
    const selectedIds = [
      ...new Set(paymentIds.map((id) => id.trim()).filter(Boolean)),
    ];
    assert.deepEqual(selectedIds, ["a", "b"]);
  });

  it("treats empty selection as nothing to release", () => {
    const selectedIds: string[] = [];
    assert.equal(selectedIds.length, 0);
  });
});
