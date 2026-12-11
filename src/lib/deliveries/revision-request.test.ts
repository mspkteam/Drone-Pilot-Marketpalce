import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  composeRevisionFeedback,
  parseRevisionFeedback,
  validateRevisionRequest,
} from "@/lib/deliveries/revision-request";

describe("revision request brief", () => {
  it("requires reasons, changes, and acceptance", () => {
    const missingReasons = validateRevisionRequest({
      reasons: [],
      priority: "standard",
      changes: "Replace stills 1-3 with sharper midday frames.",
      acceptance: "All stills are sharp and site perimeter is covered.",
    });
    assert.equal(missingReasons.ok, false);
    if (!missingReasons.ok) assert.equal(missingReasons.field, "reasons");
  });

  it("composes a structured brief the pilot can follow", () => {
    const result = validateRevisionRequest({
      reasons: ["quality", "missing"],
      priority: "urgent",
      changes: "Replace stills 3–5 and add the overview clip.",
      acceptance: "Overview clip is 10–15s and stills are sharp.",
    });
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.match(result.feedback, /REVISION REQUEST/);
    assert.match(result.feedback, /Priority: Urgent/);
    assert.match(result.feedback, /Quality issues/);
    assert.match(result.feedback, /Accepted when:/);

    const parsed = parseRevisionFeedback(result.feedback);
    assert.equal(parsed.structured, true);
    if (!parsed.structured) return;
    assert.equal(parsed.priority, "Urgent");
    assert.match(parsed.changes ?? "", /overview clip/i);
  });

  it("keeps legacy free-text feedback readable", () => {
    const parsed = parseRevisionFeedback("Please redo the north fence shots.");
    assert.equal(parsed.structured, false);
    if (parsed.structured) return;
    assert.equal(parsed.raw, "Please redo the north fence shots.");
  });

  it("composeRevisionFeedback is stable", () => {
    const text = composeRevisionFeedback({
      reasons: ["brief"],
      priority: "standard",
      changes: "Follow the original flight path.",
      acceptance: "Path matches the brief map.",
    });
    assert.match(text, /Off brief \/ scope/);
  });
});
