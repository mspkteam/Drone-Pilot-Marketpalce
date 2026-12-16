import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canReactivateAt,
  gracePeriodElapsedPercent,
  gracePeriodRemainingPercent,
  purgeCutoffDate,
} from "./deactivation";

describe("account deactivation window", () => {
  it("allows reactivation within grace days", () => {
    const deactivatedAt = new Date("2026-08-01T00:00:00.000Z");
    const now = new Date("2026-08-20T00:00:00.000Z");
    assert.equal(canReactivateAt(deactivatedAt, now, 30), true);
  });

  it("blocks reactivation after grace days", () => {
    const deactivatedAt = new Date("2026-07-01T00:00:00.000Z");
    const now = new Date("2026-08-20T00:00:00.000Z");
    assert.equal(canReactivateAt(deactivatedAt, now, 30), false);
  });

  it("purge cutoff respects custom grace days", () => {
    const now = new Date("2026-08-31T00:00:00.000Z");
    assert.equal(
      purgeCutoffDate(now, 30).toISOString(),
      "2026-08-01T00:00:00.000Z",
    );
    assert.equal(
      purgeCutoffDate(now, 10).toISOString(),
      "2026-08-21T00:00:00.000Z",
    );
  });

  it("reports grace elapsed and remaining as percentages", () => {
    const deactivatedAt = new Date("2026-08-01T00:00:00.000Z");
    const halfway = new Date("2026-08-16T00:00:00.000Z");
    assert.equal(gracePeriodElapsedPercent(deactivatedAt, halfway, 30), 50);
    assert.equal(gracePeriodRemainingPercent(deactivatedAt, halfway, 30), 50);
    assert.equal(
      gracePeriodElapsedPercent(deactivatedAt, new Date("2026-09-01T00:00:00.000Z"), 30),
      100,
    );
  });
});
