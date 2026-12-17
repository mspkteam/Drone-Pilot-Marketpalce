import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  getMonthlyProposalLimit,
  startOfUtcMonth,
} from "@/lib/membership/proposal-quota";

describe("monthly proposal quota", () => {
  it("gives A-1 three proposals per month", () => {
    assert.equal(getMonthlyProposalLimit("A1_STUDENT"), 3);
  });

  it("gives A-2 ten and A-3 thirty", () => {
    assert.equal(getMonthlyProposalLimit("A2_JUNIOR_FLIGHT_OFFICER"), 10);
    assert.equal(getMonthlyProposalLimit("A3_FLIGHT_OFFICER"), 30);
  });

  it("treats A-4+ as unlimited", () => {
    assert.equal(getMonthlyProposalLimit("A4_SENIOR_FLIGHT_OFFICER"), null);
    assert.equal(getMonthlyProposalLimit("A6_CAPTAIN"), null);
    assert.equal(getMonthlyProposalLimit("A10_COMMODORE"), null);
  });

  it("starts the month on UTC day 1", () => {
    const start = startOfUtcMonth(new Date("2026-06-15T18:00:00.000Z"));
    assert.equal(start.toISOString(), "2026-06-01T00:00:00.000Z");
  });
});
