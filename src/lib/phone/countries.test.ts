import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatPhoneE164,
  parseStoredPhone,
  validatePhoneParts,
  validatePhoneValue,
} from "@/lib/phone/countries";

describe("phone country helpers", () => {
  it("formats US numbers as E.164", () => {
    assert.equal(formatPhoneE164("US", "5551234567"), "+15551234567");
  });

  it("rejects wrong national length", () => {
    const bad = validatePhoneParts("US", "555123");
    assert.equal(bad.ok, false);
  });

  it("accepts UK 10-digit national", () => {
    const ok = validatePhoneParts("GB", "7911123456");
    assert.equal(ok.ok, true);
    if (ok.ok) assert.equal(ok.e164, "+447911123456");
  });

  it("parses stored E.164 back to parts", () => {
    const parsed = parseStoredPhone("+447911123456");
    assert.ok(parsed);
    assert.equal(parsed?.iso2, "GB");
    assert.equal(parsed?.national, "7911123456");
  });

  it("allows empty optional phone", () => {
    const empty = validatePhoneValue("");
    assert.equal(empty.ok, true);
    if (empty.ok) assert.equal(empty.e164, null);
  });
});
