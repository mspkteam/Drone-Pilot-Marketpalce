import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  applyDiscountAcrossAmounts,
  computeDiscountUsd,
  normalizePromoCode,
  scopeMatches,
  type DiscountMathInput,
} from "@/lib/discounts/math";

const percent10: DiscountMathInput = {
  discountType: "percent",
  percentOff: 10,
  amountOffUsd: null,
  appliesTo: ["membership"],
};

const fixed25All: DiscountMathInput = {
  discountType: "fixed",
  percentOff: null,
  amountOffUsd: 25,
  appliesTo: ["all"],
};

describe("discount codes helpers", () => {
  it("normalizes promo codes", () => {
    assert.equal(normalizePromoCode("  ras 10 "), "RAS-10");
  });

  it("matches scopes including all", () => {
    assert.equal(scopeMatches(["all"], "shop"), true);
    assert.equal(scopeMatches(["membership"], "shop"), false);
    assert.equal(scopeMatches(["fast_forward", "shop"], "shop"), true);
  });

  it("computes percent and fixed discounts", () => {
    assert.equal(computeDiscountUsd(percent10, 99.99), 10);
    assert.equal(computeDiscountUsd(fixed25All, 20), 20);
    assert.equal(computeDiscountUsd(fixed25All, 40), 25);
  });

  it("applies percent only to matching buckets", () => {
    const result = applyDiscountAcrossAmounts(percent10, [
      { key: "membership", scope: "membership", amountUsd: 99.99 },
      { key: "ff", scope: "fast_forward", amountUsd: 200 },
    ]);
    assert.equal(result.discounted.membership, 89.99);
    assert.equal(result.discounted.ff, 200);
    assert.equal(result.totalOffUsd, 10);
  });

  it("MEMBER15 (15% membership) reduces $99.99 annual fee to $84.99", () => {
    const member15: DiscountMathInput = {
      discountType: "percent",
      percentOff: 15,
      amountOffUsd: null,
      appliesTo: ["membership", "fast_forward"],
    };
    assert.equal(computeDiscountUsd(member15, 99.99), 15);
    const result = applyDiscountAcrossAmounts(member15, [
      { key: "membership", scope: "membership", amountUsd: 99.99 },
    ]);
    assert.equal(result.discounted.membership, 84.99);
    assert.equal(result.totalOffUsd, 15);
  });

  it("applies fixed amount across matching buckets", () => {
    const result = applyDiscountAcrossAmounts(fixed25All, [
      { key: "membership", scope: "membership", amountUsd: 10 },
      { key: "ff", scope: "fast_forward", amountUsd: 40 },
    ]);
    assert.equal(result.discounted.membership, 0);
    assert.equal(result.discounted.ff, 25);
    assert.equal(result.totalOffUsd, 25);
  });
});
