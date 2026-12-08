import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { requireCronAuth } from "@/lib/security/cron-auth";

const ROOT = process.cwd();

function read(rel: string) {
  return readFileSync(join(ROOT, rel), "utf8");
}

describe("payment route security", () => {
  it("client booking payment requires session + ownership + step-up", () => {
    const src = read("src/app/api/client/bookings/[id]/payment/route.ts");
    assert.match(src, /requireClientSession/);
    assert.match(src, /getBookingForClient/);
    assert.match(src, /requirePaymentStepUp/);
    assert.match(src, /createEscrowCheckout/);
    assert.match(src, /ensureEscrowPaymentForBooking/);
    assert.match(src, /chargeEscrowWithSavedCard/);
  });

  it("pilot booking payment is read-only and ownership-checked", () => {
    const src = read("src/app/api/pilot/bookings/[id]/payment/route.ts");
    assert.match(src, /requirePilotSession/);
    assert.match(src, /getBookingForPilot/);
    assert.doesNotMatch(src, /export async function POST/);
  });

  it("invoice PDF is scoped to the authenticated client payer", () => {
    const src = read("src/app/api/client/payments/[id]/invoice/route.ts");
    assert.match(src, /requireClientSession/);
    assert.match(src, /getInvoiceForClientPayment/);
  });

  it("uniform shop invoice PDF is scoped to the authenticated pilot owner", () => {
    const pilot = read("src/app/api/pilot/shop/orders/[id]/invoice/route.ts");
    const admin = read("src/app/api/admin/shop/orders/[id]/invoice/route.ts");
    assert.match(pilot, /requirePilotSession/);
    assert.match(pilot, /getPaidShopOrderInvoiceForPilot/);
    assert.match(admin, /requireAdminModuleView/);
    assert.match(admin, /getPaidShopOrderInvoiceForAdmin/);
  });

  it("change-order accept requires step-up and passes client into Stripe Checkout", () => {
    const route = read(
      "src/app/api/client/bookings/[id]/change-orders/[changeOrderId]/route.ts",
    );
    const lib = read("src/lib/bookings/change-orders.ts");
    assert.match(route, /requireClientSession/);
    assert.match(route, /requirePaymentStepUp/);
    assert.match(route, /clientUserId/);
    assert.match(lib, /createChangeOrderCheckout/);
  });

  it("Pay now UI opens step-up before posting payment credentials", () => {
    const bookingPay = read("src/components/payments/BookingPaymentSection.tsx");
    const billing = read(
      "src/components/dashboard/client/billing/ClientBillingPayments.tsx",
    );
    const changeOrders = read("src/components/payments/BookingChangeOrders.tsx");
    assert.match(bookingPay, /PaymentStepUpDialog/);
    assert.match(billing, /PaymentStepUpDialog/);
    assert.match(changeOrders, /PaymentStepUpDialog/);
    assert.match(bookingPay, /PaymentStepUpPayload/);
    assert.match(bookingPay, /setStepUpOpen\(true\)/);
  });

  it("escrow funding keeps completed bookings held for pilot request", () => {
    const src = read("src/lib/stripe/escrow.ts");
    const finalize = src.slice(
      src.indexOf("export async function finalizeEscrowHeld"),
      src.indexOf("export async function handleEscrowCheckoutCompleted"),
    );
    assert.match(finalize, /notifyPilotHeldEscrowReady/);
    assert.doesNotMatch(finalize, /releaseEscrowForBooking/);
    // Commission ledger must not abort hold + notify if it fails.
    assert.match(finalize, /commission ledger after hold failed/);
    assert.match(src, /handleEscrowCheckoutCompleted/);
  });

  it("day-14 cron never transfers escrow (auto-approve only)", () => {
    const src = read("src/lib/stripe/escrow.ts");
    const due = src.slice(
      src.indexOf("export async function processDueEscrowReleases"),
      src.indexOf("export type AdminPendingPayoutResult"),
    );
    assert.match(due, /notifyPilotHeldEscrowReady/);
    assert.doesNotMatch(due, /await releaseEscrowForBooking/);
    assert.match(due, /released: 0/);
  });

  it("admin Run Payouts releases selected held escrow (request optional when IDs passed)", () => {
    const src = read("src/lib/stripe/escrow.ts");
    const admin = src.slice(
      src.indexOf("export async function processAdminPendingPayouts"),
      src.indexOf("Dispute resolution for Stripe-held funds"),
    );
    assert.match(admin, /selectedIds \? \{\} : \{ payoutRequestedAt/);
    assert.match(admin, /status: "held"/);
    assert.match(admin, /status: "completed"/);
  });

  it("admin payments require commissions module permission", () => {
    const src = read("src/app/api/admin/payments/route.ts");
    assert.match(src, /requireAdminModuleView\(["']commissions["']\)/);
  });
});

describe("stripe webhook + cron security", () => {
  it("webhook verifies Stripe signature when secret is set", () => {
    const src = read("src/app/api/stripe/webhook/route.ts");
    assert.match(src, /STRIPE_WEBHOOK_SECRET/);
    assert.match(src, /constructEvent/);
    assert.match(src, /Missing stripe-signature/);
  });

  it("webhook handles escrow, change orders, failures, and card chargebacks", () => {
    const src = read("src/lib/stripe/webhook.ts");
    assert.match(src, /case "escrow"/);
    assert.match(src, /case "change_order"/);
    assert.match(src, /charge\.dispute\.created/);
    assert.match(src, /charge\.dispute\.closed/);
    assert.match(src, /payment_intent\.succeeded/);
    assert.match(src, /handleEscrowPaymentIntentSucceeded/);
    assert.match(src, /payment_intent\.payment_failed/);
    assert.match(src, /async_payment_failed/);
    assert.match(src, /persistClientCardFromCheckoutSession/);
    assert.match(src, /case "client_setup"/);
  });

  it("client saved-card list heals mismatched Stripe customers", () => {
    const src = read("src/lib/stripe/checkout.ts");
    assert.match(src, /export async function persistClientCardFromCheckoutSession/);
    assert.match(src, /customers\.list/);
    assert.match(src, /attachCardsFromRecentCheckouts/);
    assert.match(src, /stripeCustomerId: candidate\.id/);
  });

  it("escrow checkout saves the card and supports saved-card charge", () => {
    const src = read("src/lib/stripe/escrow.ts");
    const checkout = src.slice(
      src.indexOf("export async function createEscrowCheckout"),
      src.indexOf("type EscrowChargeResult"),
    );
    assert.match(checkout, /setup_future_usage:\s*"off_session"/);
    assert.match(src, /export async function chargeEscrowWithSavedCard/);
    assert.match(src, /export async function finalizeEscrowPaymentIntent/);
  });

  it("all Stripe Intents and Checkout sessions are card-only (no redirect methods)", () => {
    const cardOnly = read("src/lib/stripe/card-only.ts");
    const branding = read("src/lib/stripe/checkout-branding.ts");
    const checkout = read("src/lib/stripe/checkout.ts");
    const escrow = read("src/lib/stripe/escrow.ts");
    const bookingPay = read("src/components/payments/BookingPaymentSection.tsx");

    assert.match(cardOnly, /STRIPE_ALLOWED_PAYMENT_METHOD_TYPES/);
    assert.match(cardOnly, /"card"/);
    assert.match(branding, /STRIPE_ALLOWED_PAYMENT_METHOD_TYPES/);
    assert.match(branding, /wallet_options:\s*\{\s*link:\s*\{\s*display:\s*"never"/);
    assert.match(branding, /adaptive_pricing:\s*\{\s*enabled:\s*false/);
    assert.match(checkout, /stripeCardOnlySetupIntentParams/);
    assert.match(escrow, /stripeCardOnlyPaymentIntentParams/);
    assert.match(
      escrow.slice(
        escrow.indexOf("export async function chargeEscrowWithSavedCard"),
        escrow.indexOf("export async function finalizeEscrowPaymentIntent"),
      ),
      /stripeCardOnlyPaymentIntentParams/,
    );
    assert.match(bookingPay, /confirmCardPayment/);
    assert.match(bookingPay, /return_url:\s*window\.location\.href/);
  });

  it("dispute settlement never refunds the service fee", () => {
    const src = read("src/lib/stripe/escrow.ts");
    assert.match(src, /service fee is never refunded/);
    assert.match(src, /amount: clientCents/);
    assert.doesNotMatch(
      src,
      /Full refund includes the service fee/,
    );
  });

  it("dispute settlement never auto-transfers pilot share", () => {
    const src = read("src/lib/stripe/escrow.ts");
    const settle = src.slice(
      src.indexOf("export async function settleEscrowForDispute"),
      src.indexOf("export async function handleStripeChargeDisputeOpened"),
    );
    assert.match(settle, /refunds\.create/);
    assert.doesNotMatch(settle, /transfers\.create/);
    assert.match(settle, /status:\s*"held"/);
    assert.match(settle, /payoutRequestedAt:\s*null/);
    assert.match(settle, /status:\s*"calculated"/);
    assert.match(settle, /Request payout/);
  });

  it("cron auth rejects missing bearer when secret is configured", async () => {
    const prev = process.env.CRON_SECRET;
    process.env.CRON_SECRET = "test-cron-secret";
    try {
      const denied = requireCronAuth(new Request("http://localhost/cron"));
      assert.equal(denied.ok, false);
      if (!denied.ok) {
        assert.equal(denied.response.status, 401);
      }

      const allowed = requireCronAuth(
        new Request("http://localhost/cron", {
          headers: { authorization: "Bearer test-cron-secret" },
        }),
      );
      assert.equal(allowed.ok, true);
    } finally {
      if (prev === undefined) delete process.env.CRON_SECRET;
      else process.env.CRON_SECRET = prev;
    }
  });

  it("release-payments cron uses requireCronAuth", () => {
    const src = read("src/app/api/cron/release-payments/route.ts");
    assert.match(src, /requireCronAuth/);
  });
});
