import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  resolveOperatingRegionCode,
  suggestOperatingRegionCode,
} from "./regions";

const CODES = [
  "north-america",
  "latin-america",
  "western-europe",
  "eastern-europe",
  "middle-east",
  "africa",
  "asia-pacific",
  "oceania",
] as const;

describe("suggestOperatingRegionCode", () => {
  it("defaults Canada and United States to North America", () => {
    assert.equal(suggestOperatingRegionCode("Canada", CODES), "north-america");
    assert.equal(
      suggestOperatingRegionCode("United States", CODES),
      "north-america",
    );
  });

  it("maps other common countries", () => {
    assert.equal(
      suggestOperatingRegionCode("United Kingdom", CODES),
      "western-europe",
    );
    assert.equal(suggestOperatingRegionCode("Australia", CODES), "oceania");
    assert.equal(
      suggestOperatingRegionCode("United Arab Emirates", CODES),
      "middle-east",
    );
  });

  it("keeps a valid saved region over the country suggestion", () => {
    assert.equal(
      resolveOperatingRegionCode("oceania", "Canada", CODES),
      "oceania",
    );
  });

  it("fills from country when saved region is empty", () => {
    assert.equal(
      resolveOperatingRegionCode("", "Canada", CODES),
      "north-america",
    );
  });
});
