import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  JOB_UNLOCK_LOOKBACK_MS,
  jobUnlockApprovalWindow,
  jobUnlockedInWindow,
} from "@/lib/jobs/job-unlock-notifications";

describe("job unlock notification windows", () => {
  const now = new Date("2026-12-01T12:00:00.000Z");

  it("maps delay hours to approval window relative to now", () => {
    const { windowStart, windowEnd } = jobUnlockApprovalWindow(now, 24);
    assert.equal(windowEnd.toISOString(), "2026-11-30T12:00:00.000Z");
    assert.equal(
      windowStart.toISOString(),
      new Date(windowEnd.getTime() - JOB_UNLOCK_LOOKBACK_MS).toISOString(),
    );
  });

  it("detects unlocks inside the lookback window", () => {
    const approvedAt = new Date(now.getTime() - 24 * 60 * 60 * 1000 - 10 * 60 * 60 * 1000);
    assert.equal(jobUnlockedInWindow(approvedAt, 24, now), true);
  });

  it("ignores jobs that unlocked before the lookback", () => {
    const approvedAt = new Date(
      now.getTime() - 24 * 60 * 60 * 1000 - JOB_UNLOCK_LOOKBACK_MS - 60_000,
    );
    assert.equal(jobUnlockedInWindow(approvedAt, 24, now), false);
  });

  it("ignores jobs that are still locked", () => {
    const approvedAt = new Date(now.getTime() - 23 * 60 * 60 * 1000);
    assert.equal(jobUnlockedInWindow(approvedAt, 24, now), false);
  });

  it("handles zero-delay grades (immediate visibility)", () => {
    const approvedAt = new Date(now.getTime() - 5 * 60 * 60 * 1000);
    assert.equal(jobUnlockedInWindow(approvedAt, 0, now), true);
  });
});
