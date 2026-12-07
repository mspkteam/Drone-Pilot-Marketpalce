import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  mediaKitTreeCounts,
  NA_MEDIA_KIT_GROUPS,
} from "@/lib/org/na-media-kit-tree";

describe("North America Media Kit tree", () => {
  it("matches Media Kit totals (5 groups / 64 squadrons / 320 flights)", () => {
    const counts = mediaKitTreeCounts(NA_MEDIA_KIT_GROUPS);
    assert.equal(counts.groups, 5);
    assert.equal(counts.squadrons, 64);
    assert.equal(counts.flights, 320);
  });

  it("gives Alaska five flights for leadership structure examples", () => {
    const nw = NA_MEDIA_KIT_GROUPS.find((g) => g.code === "northwest");
    const alaska = nw?.squadrons.find((s) => s.code === "alaska");
    assert.ok(alaska);
    assert.equal(alaska?.flights.length, 5);
    assert.ok(alaska?.flights.includes("Anchorage"));
    assert.ok(alaska?.flights.includes("Fairbanks"));
  });
});
