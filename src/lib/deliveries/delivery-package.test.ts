import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  composeDeliveryPackageNotes,
  deliveryPackageDraftFromNotes,
  parseDeliveryPackageNotes,
  validateDeliveryPackage,
} from "@/lib/deliveries/delivery-package";

describe("delivery package brief", () => {
  it("requires summary, coverage, and equipment", () => {
    const missing = validateDeliveryPackage({
      summary: "",
      flightDate: "",
      equipment: "DJI Mavic 3",
      coverage: "Perimeter stills and overview clip.",
      clientNotes: "",
    });
    assert.equal(missing.ok, false);
    if (!missing.ok) assert.equal(missing.field, "summary");
  });

  it("composes and parses a structured package", () => {
    const result = validateDeliveryPackage({
      summary: "Site survey package for warehouse roof.",
      flightDate: "2026-05-01",
      equipment: "DJI Mavic 3 Enterprise",
      coverage: "24 stills + 12s overview clip in 4K.",
      clientNotes: "Raw DNG available on request.",
    });
    assert.equal(result.ok, true);
    if (!result.ok) return;
    assert.match(result.notes, /DELIVERY PACKAGE/);
    assert.match(result.notes, /Equipment: DJI Mavic 3 Enterprise/);

    const parsed = parseDeliveryPackageNotes(result.notes);
    assert.equal(parsed.structured, true);
    if (!parsed.structured) return;
    assert.match(parsed.summary ?? "", /warehouse/i);
    assert.equal(parsed.flightDate, "2026-05-01");

    const draft = deliveryPackageDraftFromNotes(result.notes);
    assert.equal(draft.equipment, "DJI Mavic 3 Enterprise");
  });

  it("keeps legacy freeform notes editable", () => {
    const draft = deliveryPackageDraftFromNotes("Final stills uploaded.");
    assert.equal(draft.clientNotes, "Final stills uploaded.");
    assert.equal(draft.summary, "");
  });

  it("compose matches validate output", () => {
    const draft = {
      summary: "Inspection deliverables",
      flightDate: "2026-06-10",
      equipment: "Autel Evo II",
      coverage: "Thermal + RGB overlay set.",
      clientNotes: "See folder labels.",
    };
    assert.equal(
      composeDeliveryPackageNotes(draft),
      validateDeliveryPackage(draft).ok
        ? (validateDeliveryPackage(draft) as { notes: string }).notes
        : "",
    );
  });
});
