import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

describe("checkout fulfillment email dedupe", () => {
  it("webhook claims session fulfillment before notifying", () => {
    const src = readFileSync(
      join(process.cwd(), "src/lib/stripe/webhook.ts"),
      "utf8",
    );
    assert.match(src, /claimCheckoutFulfillment/);
    assert.match(src, /shouldNotify && userId && result\.ok/);
    assert.match(src, /claimPaymentFailureNotify/);
  });

  it("escrow fund path uses conditional update + notify flag", () => {
    const src = readFileSync(
      join(process.cwd(), "src/lib/stripe/escrow.ts"),
      "utf8",
    );
    assert.match(src, /options\?: \{ notify\?: boolean \}/);
    assert.match(src, /updateMany/);
    assert.match(src, /shouldNotify/);
  });
});
