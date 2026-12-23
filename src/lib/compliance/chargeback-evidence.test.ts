import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { TERMS_VERSION } from "@/lib/marketing/terms-content";
import { userHasAcceptedCurrentTerms } from "@/lib/compliance/chargeback-evidence";

describe("terms acceptance gate", () => {
  it("requires the current terms version", () => {
    assert.equal(
      userHasAcceptedCurrentTerms({
        termsAcceptedAt: new Date(),
        termsVersion: TERMS_VERSION,
      }),
      true,
    );
    assert.equal(
      userHasAcceptedCurrentTerms({
        termsAcceptedAt: new Date(),
        termsVersion: "2026-11-27",
      }),
      false,
    );
    assert.equal(
      userHasAcceptedCurrentTerms({
        termsAcceptedAt: null,
        termsVersion: TERMS_VERSION,
      }),
      false,
    );
  });
});
