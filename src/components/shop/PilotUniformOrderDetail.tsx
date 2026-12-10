"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { UniformOrderStatusBadge } from "@/components/shop/UniformOrderStatusBadge";
import { StripeCheckoutPanel } from "@/components/stripe/StripeEmbeddedCheckout";
import { useCheckoutReturnPoll } from "@/hooks/useCheckoutReturnPoll";
import { useEmbeddedCheckout } from "@/hooks/useEmbeddedCheckout";
import { formatDisplayDateTime } from "@/lib/format/date";
import { getUniformPaymentStatusLabel } from "@/lib/shop/status";
import type { UniformOrderDto } from "@/types/shop";

export function PilotUniformOrderDetail({
  initialOrder,
}: {
  initialOrder: UniformOrderDto;
}) {
  const [order, setOrder] = useState(initialOrder);
  const [error, setError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const checkout = useEmbeddedCheckout();
  const [returnSessionId] = useState(() => {
    if (typeof window === "undefined") return null;
    return new URLSearchParams(window.location.search).get("session_id");
  });

  const load = useCallback(async () => {
    if (returnSessionId) {
      try {
        await fetch("/api/stripe/confirm-checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId: returnSessionId }),
        });
      } catch {
        /* poll below still runs */
      }
    }
    const res = await fetch(`/api/pilot/shop/orders/${initialOrder.id}`);
    const data = await res.json();
    if (!res.ok || !data.order) {
      throw new Error(data.error ?? "Could not refresh order.");
    }
    setOrder(data.order as UniformOrderDto);
    return data.order as UniformOrderDto;
  }, [initialOrder.id, returnSessionId]);

  const { banner, bannerTone, polling } = useCheckoutReturnPoll({
    load,
    isReady: (value) =>
      value.paymentStatus === "paid" ||
      value.status === "paid" ||
      value.status === "processing" ||
      value.status === "shipped" ||
      value.status === "delivered",
    onUpdate: setOrder,
    attempts: 10,
    intervalMs: 1500,
  });

  async function payNow() {
    setPaying(true);
    setError(null);
    try {
      const res = await fetch(`/api/pilot/shop/orders/${order.id}/pay`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Payment failed.");
      } else if (checkout.openFromResponse(data)) {
        return;
      } else if (data.order) {
        setOrder(data.order);
      }
    } catch {
      setError("Payment failed.");
    } finally {
      setPaying(false);
    }
  }

  return (
    <div className="pilot-shop-orders-page">
      <StripeCheckoutPanel
        clientSecret={checkout.clientSecret}
        publishableKey={checkout.publishableKey}
        sessionId={checkout.sessionId}
        title="Order payment"
        onClose={checkout.close}
        onComplete={() => {
          // Panel holds the "Payment done" confirmation, then closes itself.
          void load();
        }}
      />
      <header className="pilot-shop-header pilot-shop-bracket-card">
        <p className="pilot-shop-eyebrow">PILOT / UNIFORM SHOP</p>
        <h1 className="pilot-shop-title">Order</h1>
        <p className="pilot-shop-header-lead">{order.orderNumber}</p>
      </header>

      <section className="pilot-shop-order-detail-panel" aria-label="Order detail">
        <Link href="/dashboard/pilot/shop/orders" className="pilot-shop-orders-back">
          ← My orders
        </Link>

        {banner ? (
          <p
            className={
              bannerTone === "error"
                ? "pilot-shop-banner"
                : "pilot-shop-order-ship-status-copy"
            }
            role="status"
          >
            {polling ? `${banner} (updating…)` : banner}
          </p>
        ) : null}

        <div className="pilot-shop-order-detail-top">
          <h2 className="pilot-shop-order-detail-title">{order.orderNumber}</h2>
          <UniformOrderStatusBadge status={order.status} />
        </div>

        <p className="pilot-shop-order-detail-meta">
          Payment: {getUniformPaymentStatusLabel(order.paymentStatus)} · Placed{" "}
          {formatDisplayDateTime(order.placedAt)}
        </p>

        {order.status === "shipped" || order.status === "delivered" ? (
          <div className="pilot-shop-order-ship-status" role="status">
            <p className="pilot-shop-order-ship-status-title">
              {order.status === "delivered"
                ? "Delivered"
                : "Your order has shipped"}
            </p>
            <p className="pilot-shop-order-ship-status-copy">
              {order.shippedAt
                ? `Shipped ${formatDisplayDateTime(order.shippedAt)}.`
                : null}
              {order.status === "shipped"
                ? " Track fulfillment from this status — admin marks the order shipped when it leaves the warehouse."
                : " This order is marked delivered."}
            </p>
          </div>
        ) : order.status === "processing" || order.status === "paid" ? (
          <div className="pilot-shop-order-ship-status" role="status">
            <p className="pilot-shop-order-ship-status-title">
              Preparing your order
            </p>
            <p className="pilot-shop-order-ship-status-copy">
              Payment received. You will see Shipped here once the uniform leaves
              fulfillment.
            </p>
          </div>
        ) : null}

        {error ? (
          <p className="pilot-shop-banner" role="alert">
            {error}
          </p>
        ) : null}

        {order.status === "pending_payment" &&
        order.paymentStatus === "pending" ? (
          <div className="pilot-shop-order-pay-box">
            <p>
              Complete payment (${order.total.toFixed(2)}) via Stripe Checkout
              when configured, or demo pay when Stripe is off.
            </p>
            <button
              type="button"
              className="pilot-shop-order-pay-btn"
              disabled={paying}
              onClick={() => void payNow()}
            >
              {paying ? "Opening…" : "Pay now"}
            </button>
          </div>
        ) : null}

        {order.paymentStatus === "paid" ? (
          <p className="pilot-shop-order-invoice-actions">
            <a
              className="pilot-shop-order-invoice-link"
              href={`/api/pilot/shop/orders/${order.id}/invoice`}
            >
              Download invoice PDF
            </a>
          </p>
        ) : null}

        <section className="pilot-shop-order-section">
          <h3 className="pilot-shop-order-section-title">Items</h3>
          <ul className="pilot-shop-order-items">
            {order.items.map((item) => (
              <li key={item.id} className="pilot-shop-order-item">
                <span>
                  {item.productName} ({item.variantLabel}) × {item.quantity}
                </span>
                <span>${item.lineTotal.toFixed(2)}</span>
              </li>
            ))}
          </ul>
          <dl className="pilot-shop-order-totals">
            <div className="pilot-shop-order-totals-row">
              <dt>Subtotal</dt>
              <dd>${order.subtotal.toFixed(2)}</dd>
            </div>
            {order.discountAmount > 0 ? (
              <div className="pilot-shop-order-totals-row">
                <dt>
                  Discount
                  {order.discountCode ? ` (${order.discountCode})` : ""}
                </dt>
                <dd>−${order.discountAmount.toFixed(2)}</dd>
              </div>
            ) : null}
            <div className="pilot-shop-order-totals-row">
              <dt>Shipping</dt>
              <dd>${order.shippingAmount.toFixed(2)}</dd>
            </div>
            <div className="pilot-shop-order-totals-row pilot-shop-order-totals-row--total">
              <dt>Total</dt>
              <dd>${order.total.toFixed(2)}</dd>
            </div>
          </dl>
        </section>

        <section className="pilot-shop-order-section">
          <h3 className="pilot-shop-order-section-title">Ship to</h3>
          <p className="pilot-shop-order-ship-copy">
            {order.shippingName}
            {"\n"}
            {order.shippingLine1}
            {order.shippingLine2 ? `\n${order.shippingLine2}` : ""}
            {"\n"}
            {order.shippingCity}
            {order.shippingRegion ? `, ${order.shippingRegion}` : ""}{" "}
            {order.shippingPostal}
            {"\n"}
            {order.shippingCountry}
          </p>
        </section>
      </section>
    </div>
  );
}
