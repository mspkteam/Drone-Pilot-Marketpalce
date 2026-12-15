import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getMarketingSiteUrl, marketingSiteHref } from "@/lib/marketing/site-url";

describe("marketing site url", () => {
  it("defaults to www.remoteairservice.com", () => {
    const prev = process.env.NEXT_PUBLIC_MARKETING_URL;
    delete process.env.NEXT_PUBLIC_MARKETING_URL;
    try {
      assert.equal(getMarketingSiteUrl(), "https://www.remoteairservice.com");
      assert.equal(marketingSiteHref("/"), "https://www.remoteairservice.com/");
      assert.equal(
        marketingSiteHref("/waitlist"),
        "https://www.remoteairservice.com/waitlist",
      );
    } finally {
      if (prev === undefined) delete process.env.NEXT_PUBLIC_MARKETING_URL;
      else process.env.NEXT_PUBLIC_MARKETING_URL = prev;
    }
  });
});
