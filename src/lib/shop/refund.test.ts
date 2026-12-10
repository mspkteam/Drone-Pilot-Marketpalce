import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8");
}

describe("uniform shop refund + fulfillment emails", () => {
  it("cancel path refunds paid orders and awaits delivery emails", () => {
    const shop = read("src/lib/shop/shop.ts");
    assert.match(shop, /refundPaidUniformOrder/);
    assert.match(shop, /Uniform order shipped/);
    assert.match(shop, /Uniform order delivered/);
    assert.match(shop, /refund initiated|refunded/i);
    // Must await SMTP on serverless — not fire-and-forget for fulfillment.
    assert.match(shop, /await sendNotification\(\{[\s\S]*Uniform order shipped/);
    assert.match(shop, /await sendNotification\(\{[\s\S]*Uniform order delivered/);
  });

  it("paid path awaits pilot confirmation + invoice email", () => {
    const shop = read("src/lib/shop/shop.ts");
    assert.match(shop, /notifyUniformOrderPaid/);
    assert.match(shop, /await notifyUniformOrderPaid\(/);
    assert.match(shop, /forceEmail:\s*true/);
    assert.match(shop, /emailShopOrderInvoice/);
    assert.doesNotMatch(
      shop,
      /notifyAsync\(async \(\) => \{[\s\S]*Uniform order paid/,
    );
  });

  it("admin product delete soft-hides when order history exists", () => {
    const shop = read("src/lib/shop/shop.ts");
    assert.match(shop, /export async function deleteProduct/);
    assert.match(shop, /mode: "hard" \| "soft"/);
    const route = read("src/app/api/admin/shop/products/[id]/route.ts");
    assert.match(route, /export async function DELETE/);
  });

  it("refund helper uses Stripe idempotency keyed by order id", () => {
    const src = read("src/lib/shop/refund.ts");
    assert.match(src, /shop_order_refund_\$\{order\.id\}/);
    assert.match(src, /refunds\.create/);
  });
});
