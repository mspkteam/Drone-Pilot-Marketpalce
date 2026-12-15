import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  describeStripeKeyMode,
  getStripeSecretKeyMode,
} from "@/lib/stripe/key-mode";

const KEYS = [
  "STRIPE_SECRET_KEY",
  "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
  "STRIPE_WEBHOOK_SECRET",
  "VERCEL_ENV",
] as const;

const previous = new Map<string, string | undefined>();

function stash() {
  for (const key of KEYS) {
    previous.set(key, process.env[key]);
    delete process.env[key];
  }
}

function restore() {
  for (const key of KEYS) {
    const value = previous.get(key);
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  previous.clear();
}

describe("Stripe key mode", () => {
  afterEach(() => restore());

  it("detects missing, test, and live secrets", () => {
    stash();
    assert.equal(getStripeSecretKeyMode(), "missing");
    process.env.STRIPE_SECRET_KEY = "sk_test_abc";
    assert.equal(getStripeSecretKeyMode(), "test");
    process.env.STRIPE_SECRET_KEY = "sk_live_abc";
    assert.equal(getStripeSecretKeyMode(), "live");
  });

  it("describes live mode with webhook", () => {
    stash();
    process.env.STRIPE_SECRET_KEY = "sk_live_abc";
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = "pk_live_abc";
    process.env.STRIPE_WEBHOOK_SECRET = "whsec_x";
    assert.match(describeStripeKeyMode(), /LIVE mode/);
    assert.match(describeStripeKeyMode(), /webhooks/);
  });

  it("flags production still on test keys", () => {
    stash();
    process.env.VERCEL_ENV = "production";
    process.env.STRIPE_SECRET_KEY = "sk_test_abc";
    process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY = "pk_test_abc";
    assert.match(describeStripeKeyMode(), /still on test keys/i);
  });
});
