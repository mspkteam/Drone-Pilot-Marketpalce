import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  EMAIL_TEMPLATE_CATALOG,
  buildEmailVerifyTemplate,
  buildInvoiceReceiptTemplate,
  buildNotificationEmail,
  buildPasswordResetTemplate,
  renderRasEmailHtml,
  renderRasEmailText,
} from "@/lib/notifications/email-templates";
import { NOTIFICATION_TYPES } from "@/types/notification";

describe("email templates catalog", () => {
  it("covers every notification type", () => {
    for (const type of NOTIFICATION_TYPES) {
      const row = EMAIL_TEMPLATE_CATALOG.find((t) => t.id === type);
      assert.ok(row, `missing catalog entry for ${type}`);
    }
  });

  it("includes invoice_receipt standalone template", () => {
    const row = EMAIL_TEMPLATE_CATALOG.find((t) => t.id === "invoice_receipt");
    assert.ok(row);
    assert.equal(row?.eyebrow, "Invoice");
  });

  it("builds branded notification email with badge", () => {
    const content = buildNotificationEmail({
      type: "payment_update",
      title: "Membership active",
      body: "Your payment was received.",
      ctaHref: "/dashboard/pilot/subscription",
      payload: { membership: true },
    });
    assert.equal(content.eyebrow, "Payments");
    assert.equal(content.badge, "Membership");
    const html = renderRasEmailHtml(content);
    assert.match(html, /Membership active/);
    assert.match(html, /Open membership/);
    assert.match(html, /logo-email\.png/);
    assert.match(html, /href="https:\/\/www\.remoteairservice\.com"/);
    assert.match(html, /Drone Pilot Platform/);
  });

  it("builds invoice receipt template with download link", () => {
    const content = buildInvoiceReceiptTemplate({
      invoiceLabel: "SHOP-INV-ABC123",
      summary: "Payment received for Uniform Shop order U-100.",
      ctaHref: "/api/pilot/shop/orders/ord-1/invoice",
      ctaLabel: "Download invoice",
    });
    assert.match(content.subject, /SHOP-INV-ABC123/);
    assert.equal(content.eyebrow, "Invoice");
    assert.equal(content.badge, "Receipt");
    const html = renderRasEmailHtml(content);
    assert.match(html, /download your invoice PDF/i);
    assert.match(html, /Download invoice/);
    assert.match(html, /\/api\/pilot\/shop\/orders\/ord-1\/invoice/);
    assert.match(renderRasEmailText(content), /SHOP-INV-ABC123/);
  });

  it("builds auth verify and reset templates", () => {
    const verify = buildEmailVerifyTemplate("https://example.com/verify");
    const reset = buildPasswordResetTemplate("https://example.com/reset");
    assert.match(renderRasEmailHtml(verify), /Confirm email/);
    assert.match(renderRasEmailHtml(reset), /Choose a new password/);
  });
});
