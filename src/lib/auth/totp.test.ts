import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { generate } from "otplib";
import {
  createTotpSecret,
  generateBackupCodes,
  hashBackupCodes,
  consumeBackupCode,
  verifyTotpToken,
  encryptSecretForStorage,
  decryptSecretFromStorage,
} from "@/lib/auth/totp";

describe("admin TOTP helpers", () => {
  it("encrypts and decrypts secrets", () => {
    process.env.AUTH_SECRET = process.env.AUTH_SECRET || "test-auth-secret-for-totp";
    const secret = createTotpSecret();
    const enc = encryptSecretForStorage(secret);
    assert.notEqual(enc, secret);
    assert.equal(decryptSecretFromStorage(enc), secret);
  });

  it("verifies a live TOTP token", async () => {
    process.env.AUTH_SECRET = process.env.AUTH_SECRET || "test-auth-secret-for-totp";
    const secret = createTotpSecret();
    const token = await generate({ secret });
    assert.equal(await verifyTotpToken(secret, token), true);
    assert.equal(await verifyTotpToken(secret, "000000"), false);
  });

  it("consumes backup codes once", async () => {
    const codes = generateBackupCodes();
    assert.equal(codes.length, 8);
    const json = await hashBackupCodes(codes);
    const first = await consumeBackupCode(json, codes[0]!);
    assert.equal(first.ok, true);
    if (!first.ok) return;
    const again = await consumeBackupCode(first.nextJson, codes[0]!);
    assert.equal(again.ok, false);
  });
});
