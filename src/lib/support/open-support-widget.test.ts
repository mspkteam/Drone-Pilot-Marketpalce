import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { supportChatIdFromLocation } from "@/lib/support/open-support-widget";

describe("support chat deep links", () => {
  it("reads the pilot support chat query", () => {
    assert.equal(
      supportChatIdFromLocation("?chat=cmxxenqdh000008jqpwqqhd3e"),
      "cmxxenqdh000008jqpwqqhd3e",
    );
  });

  it("reads the client supportChat query", () => {
    assert.equal(supportChatIdFromLocation("supportChat=chat-9"), "chat-9");
  });

  it("returns null when no ticket is referenced", () => {
    assert.equal(supportChatIdFromLocation(""), null);
    assert.equal(supportChatIdFromLocation("?foo=1"), null);
  });
});
