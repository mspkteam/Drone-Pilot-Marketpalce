import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildCriticalActionQueueItems } from "@/lib/admin/critical-action-queue";

describe("buildCriticalActionQueueItems", () => {
  it("omits zero-count categories", () => {
    const items = buildCriticalActionQueueItems({
      pendingVerifications: 0,
      pendingPilots: 0,
      pendingClients: 0,
      pendingJobs: 0,
      openDisputes: 0,
      payoutRequests: 0,
      pendingWingRequests: 0,
    });
    assert.equal(items.length, 0);
  });

  it("prioritizes disputes and payout requests, and includes counts", () => {
    const items = buildCriticalActionQueueItems({
      pendingVerifications: 3,
      pendingPilots: 2,
      pendingClients: 1,
      pendingJobs: 4,
      openDisputes: 2,
      payoutRequests: 5,
      pendingWingRequests: 1,
    });

    assert.equal(items[0]?.id, "critical-disputes");
    assert.equal(items[1]?.id, "critical-payout-requests");
    assert.match(items[0]!.text, /2 disputes/);
    assert.match(items[1]!.text, /5 pilots/);
    assert.ok(items.some((item) => item.id === "critical-verifications"));
    assert.ok(items.some((item) => item.href.includes("/admin/pilots")));
  });

  it("caps the queue length", () => {
    const items = buildCriticalActionQueueItems({
      pendingVerifications: 1,
      pendingPilots: 1,
      pendingClients: 1,
      pendingJobs: 1,
      openDisputes: 1,
      payoutRequests: 1,
      pendingWingRequests: 1,
    });
    assert.ok(items.length <= 7);
  });
});
