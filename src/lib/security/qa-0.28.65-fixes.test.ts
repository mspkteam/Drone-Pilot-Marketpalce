import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { buildInvoiceReceiptTemplate } from "@/lib/notifications/email-templates";
import { renderRasEmailHtml } from "@/lib/notifications/email-templates";
import path from "node:path";

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8");
}

describe("0.28.65 QA — invoice deep link, payment hold, moderator perms", () => {
  it("shop invoice email CTA points at Pilot Orders, not Management or raw API", async () => {
    const src = read("src/lib/notifications/invoice-email.ts");
    assert.match(src, /\/dashboard\/pilot\/shop\/orders\/\$\{orderId\}/);
    assert.match(src, /ctaLabel:\s*"View order"/);
    assert.doesNotMatch(src, /\/api\/pilot\/shop\/orders\/\$\{orderId\}\/invoice/);

    const content = buildInvoiceReceiptTemplate({
      invoiceLabel: "SHOP-INV-TEST01",
      summary: "Payment received for Uniform Shop order U-1.",
      ctaHref: "/dashboard/pilot/shop/orders/ord_qa_1",
      ctaLabel: "View order",
    });
    const html = renderRasEmailHtml(content);
    assert.match(html, /View order/);
    assert.match(html, /\/dashboard\/pilot\/shop\/orders\/ord_qa_1/);
    assert.doesNotMatch(html, /\/dashboard\/admin/);
  });

  it("auth middleware auto-enters Pilot mode for /dashboard/pilot deep links", () => {
    const src = read("src/auth.config.ts");
    assert.match(src, /redirectWithDashboardMode/);
    assert.match(src, /dashboardType === "pilot"/);
    assert.match(src, /mode === "management"/);
    assert.match(src, /redirectWithDashboardMode\(request,\s*"pilot"\)/);
    assert.match(src, /redirectWithDashboardMode\(request,\s*"management"\)/);
  });

  it("embedded checkout holds Payment done confirmation before closing", () => {
    const src = read("src/components/stripe/StripeEmbeddedCheckout.tsx");
    assert.match(src, /SUCCESS_HOLD_MS\s*=\s*8000/);
    assert.match(src, /Payment done/);
    assert.match(src, /setPaymentDone\(true\)/);
    assert.match(src, /window\.setTimeout/);
    // Must not call onComplete/onClose immediately on Stripe complete.
    assert.match(src, /SUCCESS_HOLD_MS\)/);
  });

  it("checkout return banner persists across remount and holds success message", () => {
    const src = read("src/hooks/useCheckoutReturnPoll.ts");
    assert.match(src, /ras_checkout_return/);
    assert.match(src, /sessionStorage/);
    assert.match(src, /SUCCESS_BANNER_MIN_MS\s*=\s*8000/);
  });

  it("moderator permission saves revalidate admin layout and layout is dynamic", () => {
    const route = read("src/app/api/admin/permissions/[userId]/route.ts");
    assert.match(route, /revalidatePath\("\/dashboard\/admin",\s*"layout"\)/);
    assert.match(route, /revalidatePath\("\/dashboard\/admin\/permissions"\)/);

    const layout = read("src/app/dashboard/admin/layout.tsx");
    assert.match(layout, /export const dynamic = "force-dynamic"/);

    const appoint = read("src/lib/admin/provider-org-appointments.ts");
    assert.match(appoint, /moderatorPermissionRecord\.create/);
    assert.match(appoint, /isElevatedProviderAccess/);
  });
});
