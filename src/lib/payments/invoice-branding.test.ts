import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { getInvoicePlatformProfile } from "@/lib/payments/invoice-branding";

const KEYS = [
  "INVOICE_LEGAL_NAME",
  "INVOICE_LEGAL_ADDRESS",
  "INVOICE_TAX_ID",
  "INVOICE_SUPPORT_EMAIL",
  "EMAIL_FROM",
] as const;

const previous = new Map<string, string | undefined>();

function stashEnv() {
  for (const key of KEYS) {
    previous.set(key, process.env[key]);
  }
}

function restoreEnv() {
  for (const key of KEYS) {
    const value = previous.get(key);
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

describe("invoice branding", () => {
  afterEach(() => {
    restoreEnv();
  });

  it("defaults to Remote Air Service and ignores legacy product name", () => {
    stashEnv();
    delete process.env.INVOICE_LEGAL_NAME;
    delete process.env.INVOICE_TAX_ID;
    const profile = getInvoicePlatformProfile();
    assert.equal(profile.legalName, "Remote Air Service");
    assert.equal(profile.taxId, null);
  });

  it("replaces Drone Pilot Platform env override", () => {
    stashEnv();
    process.env.INVOICE_LEGAL_NAME = "Drone Pilot Platform";
    process.env.INVOICE_TAX_ID = "Null";
    const profile = getInvoicePlatformProfile();
    assert.equal(profile.legalName, "Remote Air Service");
    assert.equal(profile.taxId, null);
  });
});
