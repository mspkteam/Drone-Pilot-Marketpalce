import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import {
  STRIPE_ALLOWED_PAYMENT_METHOD_TYPES,
  stripeCardOnlyPaymentIntentParams,
  stripeCardOnlySetupIntentParams,
} from "@/lib/stripe/card-only";
import { embeddedCheckoutBaseParams } from "@/lib/stripe/checkout-branding";
import {
  calculatePaymentBreakdown,
  DEFAULT_COMMISSION_RATE,
  SERVICE_FEE_RATE,
} from "@/lib/commission/constants";
import {
  parseCommissionPercent,
  validateCommissionRows,
  validateManageRuleRows,
} from "@/lib/admin/platform-settings";
import { computeEscrowAmountsCents } from "@/lib/stripe/money";

const ROOT = process.cwd();

function read(rel: string) {
  return readFileSync(join(ROOT, rel), "utf8");
}

describe("card-only payment policy", () => {
  it("allows only card for PaymentIntent and SetupIntent", () => {
    assert.deepEqual([...STRIPE_ALLOWED_PAYMENT_METHOD_TYPES], ["card"]);
    assert.deepEqual(
      [...stripeCardOnlyPaymentIntentParams.allowed_payment_method_types],
      ["card"],
    );
    assert.deepEqual(
      [...stripeCardOnlySetupIntentParams.allowed_payment_method_types],
      ["card"],
    );
  });

  it("embedded Checkout is card-only with Link and adaptive pricing off", () => {
    const base = embeddedCheckoutBaseParams(
      "https://example.com/dashboard/client/payments?session_id={CHECKOUT_SESSION_ID}",
      { mode: "payment" },
    ) as Record<string, unknown>;
    assert.deepEqual(base.allowed_payment_method_types, ["card"]);
    assert.deepEqual(base.wallet_options, { link: { display: "never" } });
    assert.deepEqual(base.adaptive_pricing, { enabled: false });
    assert.equal(base.ui_mode, "embedded_page");
  });

  it("setup-mode Checkout omits pay submit_type", () => {
    const setup = embeddedCheckoutBaseParams(
      "https://example.com/dashboard/client/payments?setup=success",
      { mode: "setup" },
    ) as Record<string, unknown>;
    assert.equal(setup.submit_type, undefined);
    assert.deepEqual(setup.allowed_payment_method_types, ["card"]);
  });
});

describe("escrow money math stays consistent", () => {
  it("matches commission breakdown for default 15% + 6% fee", () => {
    const job = 2500;
    const cents = computeEscrowAmountsCents(job, DEFAULT_COMMISSION_RATE);
    const breakdown = calculatePaymentBreakdown(job);
    assert.equal(cents.jobCents, 250000);
    assert.equal(cents.serviceFeeCents, Math.round(job * SERVICE_FEE_RATE * 100));
    assert.equal(cents.totalCents, Math.round(breakdown.totalClientPays * 100));
    assert.equal(cents.pilotNetCents, Math.round(breakdown.pilotNet * 100));
    assert.equal(cents.commissionCents, Math.round(breakdown.rasCommission * 100));
  });

  it("applies per-pilot override without changing service fee", () => {
    const cents = computeEscrowAmountsCents(1000, 0.1);
    assert.equal(cents.serviceFeeCents, 6000);
    assert.equal(cents.commissionCents, 10000);
    assert.equal(cents.pilotNetCents, 90000);
    assert.equal(cents.totalCents, 106000);
  });
});

describe("Fees & Commission settings validation", () => {
  it("accepts Stripe pass-through manage-rule values", () => {
    assert.equal(
      validateManageRuleRows([
        {
          id: "payment-processing",
          label: "Payment processing",
          description: "Stripe pass-through",
          value: "2.9% + $0.3",
        },
        {
          id: "withdrawal-fee",
          label: "Withdrawal fee",
          description: "Per pilot payout",
          value: "$1.50",
        },
        {
          id: "currency-conversion",
          label: "Currency conversion",
          description: "Above mid-market rate",
          value: "1.2%",
        },
      ]),
      null,
    );
  });

  it("rejects empty manage-rule values", () => {
    assert.match(
      validateManageRuleRows([
        {
          id: "payment-processing",
          label: "Payment processing",
          value: "   ",
        },
      ]) ?? "",
      /needs a value/i,
    );
  });

  it("still requires percent values for grade commission rows", () => {
    assert.match(
      validateCommissionRows(
        [{ id: "grade-a1", label: "A-1", value: "2.9% + $0.3" }],
        "Grade commission",
      ) ?? "",
      /percent/i,
    );
    assert.equal(parseCommissionPercent("15%"), 0.15);
  });
});

describe("saved payment methods system", () => {
  it("billing payment-methods API is client-auth and supports list/save/delete", () => {
    const route = read("src/app/api/client/billing/payment-methods/route.ts");
    assert.match(route, /requireClientSession/);
    assert.match(route, /requireOnboardedClient/);
    assert.match(route, /listClientPaymentMethods/);
    assert.match(route, /createClientCardSetupIntent/);
    assert.match(route, /detachClientPaymentMethod/);
    assert.match(route, /export async function GET/);
    assert.match(route, /export async function POST/);
    assert.match(route, /export async function DELETE/);
  });

  it("SetupIntent save path is card-only off_session client_setup", () => {
    const checkout = read("src/lib/stripe/checkout.ts");
    const setup = checkout.slice(
      checkout.indexOf("export async function createClientCardSetupIntent"),
      checkout.indexOf("export async function createClientSetupCheckout"),
    );
    assert.match(setup, /stripeCardOnlySetupIntentParams/);
    assert.match(setup, /usage:\s*"off_session"/);
    assert.match(setup, /kind:\s*"client_setup"/);
    assert.match(setup, /setupIntents\.create/);
  });

  it("save-card UI posts to payment-methods and confirms SetupIntent", () => {
    const form = read("src/components/payments/ClientSaveCardForm.tsx");
    assert.match(form, /\/api\/client\/billing\/payment-methods/);
    assert.match(form, /method:\s*"POST"/);
    assert.match(form, /confirmSetup/);
    assert.match(form, /PaymentElement/);
  });

  it("billing page lists and removes saved cards", () => {
    const billing = read(
      "src/components/dashboard/client/billing/ClientBillingPayments.tsx",
    );
    assert.match(billing, /\/api\/client\/billing\/payment-methods/);
    assert.match(billing, /ClientSaveCardForm/);
    assert.match(billing, /method:\s*"DELETE"/);
  });

  it("escrow checkout saves card for later and saved-card charge is card-only", () => {
    const escrow = read("src/lib/stripe/escrow.ts");
    const checkout = escrow.slice(
      escrow.indexOf("export async function createEscrowCheckout"),
      escrow.indexOf("type EscrowChargeResult"),
    );
    assert.match(checkout, /setup_future_usage:\s*"off_session"/);

    const charge = escrow.slice(
      escrow.indexOf("export async function chargeEscrowWithSavedCard"),
      escrow.indexOf("export async function finalizeEscrowPaymentIntent"),
    );
    assert.match(charge, /stripeCardOnlyPaymentIntentParams/);
    assert.doesNotMatch(charge, /setup_future_usage/);
    assert.match(charge, /payment_method:\s*paymentMethodId/);
  });

  it("booking pay API routes saved card, 3DS finalize, and Checkout", () => {
    const route = read("src/app/api/client/bookings/[id]/payment/route.ts");
    assert.match(route, /paymentMethodId/);
    assert.match(route, /chargeEscrowWithSavedCard/);
    assert.match(route, /paymentIntentId/);
    assert.match(route, /finalizeEscrowPaymentIntent/);
    assert.match(route, /createEscrowCheckout/);
    assert.match(route, /requirePaymentStepUp/);
  });

  it("Pay now UI supports saved card + 3DS confirmCardPayment return_url", () => {
    const ui = read("src/components/payments/BookingPaymentSection.tsx");
    assert.match(ui, /kind:\s*"saved_card"/);
    assert.match(ui, /paymentMethodId/);
    assert.match(ui, /confirmCardPayment/);
    assert.match(ui, /return_url:\s*window\.location\.href/);
    assert.match(ui, /PaymentStepUpDialog/);
  });
});

describe("payout and commission gates stay payment-safe", () => {
  it("pilot rate resolution uses override or platform default, not grade table", () => {
    const src = read("src/lib/admin/pilot-rates.ts");
    assert.match(src, /Grade-based rates are not used for marketplace commission/);
    assert.match(src, /commissionOverrideEnabled/);
    assert.match(src, /getEffectiveCommissionRate\(\)/);
  });

  it("release still requires Connect complete and held status", () => {
    const src = read("src/lib/stripe/escrow.ts");
    const release = src.slice(
      src.indexOf("export async function releaseEscrowForBooking"),
      src.indexOf("export async function notifyPilotHeldEscrowReady"),
    );
    assert.match(release, /status !== "held"/);
    assert.match(release, /held_dispute/);
    assert.match(release, /stripeConnectStatus !== "complete"/);
    assert.match(release, /transfers\.create/);
    assert.match(release, /status:\s*"collected"/);
  });

  it("open disputes stay out of eligible payout list", () => {
    const src = read("src/lib/admin/eligible-payouts.ts");
    assert.match(src, /status: "held"/);
    assert.match(src, /status: "completed"/);
    assert.match(src, /resolved.*closed|closed.*resolved/);
  });
});
