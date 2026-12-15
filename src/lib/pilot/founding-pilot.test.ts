import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

describe("Founding Pilot badge", () => {
  it("ships the public badge asset", () => {
    const asset = path.join(process.cwd(), "public", "badges", "founding-pilot.png");
    assert.equal(existsSync(asset), true);
  });

  it("exposes isFoundingPilot on PilotProfile schema", () => {
    const schema = readFileSync(
      path.join(process.cwd(), "prisma", "schema.prisma"),
      "utf8",
    );
    assert.match(schema, /isFoundingPilot\s+Boolean\s+@default\(false\)/);
  });

  it("maps founding flag on public pilot DTO", () => {
    const src = readFileSync(
      path.join(process.cwd(), "src", "lib", "pilot", "public.ts"),
      "utf8",
    );
    assert.match(src, /isFoundingPilot:\s*profile\.isFoundingPilot/);
  });
});
