"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { UniformOrderStatusBadge } from "@/components/shop/UniformOrderStatusBadge";
import { formatDisplayDateShort } from "@/lib/format/date";
import type { UniformOrderDto } from "@/types/shop";

export function PilotUniformOrdersList() {
  const [orders, setOrders] = useState<UniformOrderDto[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/pilot/shop/orders");
      const data = await res.json();
      setOrders(res.ok ? (data.orders ?? []) : []);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="pilot-shop-orders-page">
      <header className="pilot-shop-header pilot-shop-bracket-card">
        <p className="pilot-shop-eyebrow">PILOT / UNIFORM SHOP</p>
        <h1 className="pilot-shop-title">Uniform orders</h1>
        <p className="pilot-shop-header-lead">
          Track payment, packing, and shipment for insignia and uniform purchases.
        </p>
      </header>

      <section className="pilot-shop-orders-panel" aria-label="Orders">
        <div className="pilot-shop-orders-panel-head">
          <h2 className="pilot-shop-orders-panel-title">My orders</h2>
          <div className="pilot-shop-orders-panel-actions">
            <Link href="/dashboard/pilot/shop" className="pilot-shop-orders-back">
              ← Back to shop
            </Link>
            <button
              type="button"
              className="pilot-shop-orders-refresh"
              onClick={() => void load()}
            >
              Refresh
            </button>
          </div>
        </div>

        {loading ? (
          <p className="pilot-shop-orders-loading">Loading orders…</p>
        ) : orders.length === 0 ? (
          <div className="pilot-shop-orders-empty-card">
            <p className="pilot-shop-orders-empty">No orders yet.</p>
            <Link href="/dashboard/pilot/shop" className="pilot-shop-orders-cta">
              Browse the shop
            </Link>
          </div>
        ) : (
          <ul className="pilot-shop-orders-list">
            {orders.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/dashboard/pilot/shop/orders/${o.id}`}
                  className="pilot-shop-order-row"
                >
                  <div className="pilot-shop-order-main">
                    <p className="pilot-shop-order-number">{o.orderNumber}</p>
                    <p className="pilot-shop-order-meta">
                      Placed {formatDisplayDateShort(o.placedAt)}
                      {o.items?.length
                        ? ` · ${o.items.length} item${o.items.length === 1 ? "" : "s"}`
                        : ""}
                    </p>
                  </div>
                  <div className="pilot-shop-order-side">
                    <p className="pilot-shop-order-total">${o.total.toFixed(2)}</p>
                    <UniformOrderStatusBadge status={o.status} />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
