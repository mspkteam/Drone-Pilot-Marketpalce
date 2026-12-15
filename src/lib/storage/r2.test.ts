import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { getR2Config, isR2Configured, publicR2Url } from "@/lib/storage/r2";

const KEYS = [
  "R2_ACCOUNT_ID",
  "R2_ACCESS_KEY_ID",
  "R2_SECRET_ACCESS_KEY",
  "R2_BUCKET",
  "R2_PUBLIC_BASE_URL",
] as const;

const previous = new Map<string, string | undefined>();

function stashEnv() {
  for (const key of KEYS) {
    previous.set(key, process.env[key]);
    delete process.env[key];
  }
}

function restoreEnv() {
  for (const key of KEYS) {
    const value = previous.get(key);
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  previous.clear();
}

describe("Cloudflare R2 config", () => {
  afterEach(() => {
    restoreEnv();
  });

  it("reports not configured without env", () => {
    stashEnv();
    assert.equal(isR2Configured(), false);
    assert.equal(getR2Config(), null);
  });

  it("requires all credential fields", () => {
    stashEnv();
    process.env.R2_ACCOUNT_ID = "acct";
    process.env.R2_ACCESS_KEY_ID = "key";
    process.env.R2_SECRET_ACCESS_KEY = "secret";
    assert.equal(isR2Configured(), false);

    process.env.R2_BUCKET = "ras-uploads";
    assert.equal(isR2Configured(), true);
    const config = getR2Config();
    assert.equal(config?.bucket, "ras-uploads");
    assert.equal(config?.publicBaseUrl, null);
  });

  it("builds public URLs from R2_PUBLIC_BASE_URL", () => {
    stashEnv();
    process.env.R2_ACCOUNT_ID = "acct";
    process.env.R2_ACCESS_KEY_ID = "key";
    process.env.R2_SECRET_ACCESS_KEY = "secret";
    process.env.R2_BUCKET = "ras-uploads";
    process.env.R2_PUBLIC_BASE_URL = "https://cdn.example.com/";
    assert.equal(
      publicR2Url("shop/products/a.png"),
      "https://cdn.example.com/shop/products/a.png",
    );
  });
});
