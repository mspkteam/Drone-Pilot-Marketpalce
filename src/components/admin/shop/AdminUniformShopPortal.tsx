"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminShopInventoryRow } from "@/components/admin/shop/AdminShopInventoryRow";
import { AdminShopOrderRow } from "@/components/admin/shop/AdminShopOrderRow";
import { AdminShopProductModal } from "@/components/admin/shop/AdminShopProductModal";
import type {
  AdminInventoryRowDto,
  AdminShopEngineDataDto,
  ShopProductFormInput,
} from "@/types/admin-shop";

function isPositiveGrowth(subtext: string): boolean {
  return subtext.trim().startsWith("+");
}

function formatMoney(amount: number): string {
  return `$${amount.toLocaleString()}`;
}

type AdminUniformShopPortalProps = {
  canCreateProducts: boolean;
  canManageInventory: boolean;
};

export function AdminUniformShopPortal({
  canCreateProducts,
  canManageInventory,
}: AdminUniformShopPortalProps) {
  const canEditProducts = canCreateProducts || canManageInventory;
  const [data, setData] = useState<AdminShopEngineDataDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [inventorySearch, setInventorySearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">(
    "all",
  );
  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingProduct, setEditingProduct] = useState<AdminInventoryRowDto | null>(
    null,
  );
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/shop-engine");
      const json = (await res.json()) as AdminShopEngineDataDto & { error?: string };
      if (!res.ok) {
        setError(json.error ?? "Failed to load shop data.");
        setData(null);
      } else {
        setData(json);
      }
    } catch {
      setError("Failed to load shop data.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const statusCounts = useMemo(() => {
    const rows = data?.inventory ?? [];
    return {
      all: rows.length,
      published: rows.filter((row) => row.isActive).length,
      draft: rows.filter((row) => !row.isActive).length,
    };
  }, [data?.inventory]);

  const filteredInventory = useMemo(() => {
    const query = inventorySearch.trim().toLowerCase();
    const rows = data?.inventory ?? [];
    return rows.filter((row) => {
      if (statusFilter === "published" && !row.isActive) return false;
      if (statusFilter === "draft" && row.isActive) return false;
      if (!query) return true;
      return (
        row.name.toLowerCase().includes(query) ||
        row.sku.toLowerCase().includes(query) ||
        row.category.toLowerCase().includes(query)
      );
    });
  }, [data?.inventory, inventorySearch, statusFilter]);

  async function handleSaveProduct(input: ShopProductFormInput) {
    if (modalMode === "create" && !canCreateProducts) return;
    if (modalMode === "edit" && !canEditProducts) return;
    if (modalMode === "edit" && editingProduct?.isMock) {
      setModalError(
        "Sample products are preview-only until real catalog items exist in the database.",
      );
      return;
    }

    setSaving(true);
    setModalError(null);
    try {
      const variantPayload = input.variants.map((v) => ({
        id: v.id,
        sku: v.sku,
        label: v.label,
        size: v.size || null,
        color: v.color || null,
        price: v.price,
        stockQuantity: v.stockQuantity,
        isActive: v.isActive ?? true,
      }));

      if (modalMode === "create") {
        const productRes = await fetch("/api/admin/shop/products", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: input.name,
            description: input.description,
            imageUrls: input.imageUrls,
            isActive: input.isActive,
            category: input.category,
            isDigital: input.isDigital,
            stockThreshold: input.stockThreshold,
            minTierCode: input.minTierCode || null,
            exactTierCode: input.exactTierCode || null,
            requiredWingCode: input.requiredWingCode || null,
            variants: variantPayload,
          }),
        });
        const productJson = await productRes.json();
        if (!productRes.ok) {
          setModalError(productJson.error ?? "Product create failed.");
          return;
        }

        setSuccess(
          input.isActive
            ? `Product "${input.name}" published.`
            : `Draft "${input.name}" saved.`,
        );
        setModalMode(null);
        await load();
      } else if (modalMode === "edit" && editingProduct) {
        const productRes = await fetch(
          `/api/admin/shop/products/${editingProduct.productId}`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: input.name,
              description: input.description,
              imageUrls: input.imageUrls,
              isActive: input.isActive,
              category: input.category,
              isDigital: input.isDigital,
              stockThreshold: input.stockThreshold,
              minTierCode: input.minTierCode || null,
              exactTierCode: input.exactTierCode || null,
              requiredWingCode: input.requiredWingCode || null,
              variants: variantPayload,
            }),
          },
        );
        const productJson = await productRes.json();
        if (!productRes.ok) {
          setModalError(productJson.error ?? "Product update failed.");
          return;
        }

        setSuccess(
          input.isActive
            ? `Product "${input.name}" published.`
            : `Draft "${input.name}" saved.`,
        );
        setModalMode(null);
        setEditingProduct(null);
        await load();
      }
    } catch {
      setModalError("Save failed.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteProduct() {
    if (!editingProduct || editingProduct.isMock || !canEditProducts) return;
    const confirmed = window.confirm(
      `Delete "${editingProduct.name}"? Products with past orders are hidden as drafts instead of removed.`,
    );
    if (!confirmed) return;

    setDeleting(true);
    setModalError(null);
    try {
      const res = await fetch(
        `/api/admin/shop/products/${editingProduct.productId}`,
        { method: "DELETE" },
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setModalError(json.error ?? "Delete failed.");
        return;
      }
      setSuccess(json.message ?? `Product "${editingProduct.name}" deleted.`);
      setModalMode(null);
      setEditingProduct(null);
      await load();
    } catch {
      setModalError("Delete failed.");
    } finally {
      setDeleting(false);
    }
  }

  const stats = data?.stats;
  const recentOrders = data?.recentOrders ?? [];
  const fulfillmentPercent = data?.fulfillmentPercent ?? 82;

  if (loading) {
    return <p className="admin-shop-loading">Loading products & orders…</p>;
  }

  return (
    <div className="admin-shop-page">
      <section
        className="admin-shop-hero admin-ops-bracket-card"
        aria-label="Uniform shop products and orders"
      >
        <div className="admin-ops-hero-glow" aria-hidden />
        <div className="admin-shop-hero-inner">
          <div className="admin-shop-hero-copy">
            <p className="admin-ops-eyebrow">UNIFORM SHOP</p>
            <h1 className="admin-shop-hero-title">Uniform Shop</h1>
            <p className="admin-shop-hero-desc">
              Official uniform store: products, inventory and fulfillment in one place.
            </p>
          </div>
          {canCreateProducts ? (
            <button
              type="button"
              className="admin-shop-btn-gold"
              onClick={() => {
                setModalError(null);
                setEditingProduct(null);
                setModalMode("create");
              }}
            >
              ADD PRODUCT
            </button>
          ) : null}
        </div>
      </section>

      {error ? (
        <p className="admin-shop-banner admin-shop-banner--error" role="alert">
          {error}
        </p>
      ) : null}

      {success ? (
        <p className="admin-shop-banner admin-shop-banner--success" role="status">
          {success}
        </p>
      ) : null}

      {data?.usingMockInventory ? (
        <p className="admin-shop-banner admin-shop-banner--info" role="status">
          Showing sample inventory until products exist in the database. Add a product to
          seed the pilot shop catalog.
        </p>
      ) : null}

      {data?.usingMockOrders ? (
        <p className="admin-shop-banner admin-shop-banner--info" role="status">
          Showing sample recent orders until pilot uniform orders exist.
        </p>
      ) : null}

      {stats ? (
        <section className="admin-shop-stats-grid" aria-label="Shop metrics">
          <article className="admin-shop-stat-card">
            <p className="admin-shop-stat-label">REVENUE (30D)</p>
            <p className="admin-shop-stat-value">{formatMoney(stats.revenue30d)}</p>
            <p
              className={`admin-shop-stat-sub${
                isPositiveGrowth(stats.revenue30dSubtext)
                  ? " admin-shop-stat-sub--success"
                  : ""
              }`}
            >
              {stats.revenue30dSubtext}
            </p>
          </article>
          <article className="admin-shop-stat-card">
            <p className="admin-shop-stat-label">ORDERS (30D)</p>
            <p className="admin-shop-stat-value">{stats.orders30d.toLocaleString()}</p>
          </article>
          <article className="admin-shop-stat-card">
            <p className="admin-shop-stat-label">LOW STOCK SKUS</p>
            <p className="admin-shop-stat-value">{stats.lowStockSkus}</p>
            <p className="admin-shop-stat-sub">{stats.lowStockSubtext}</p>
          </article>
          <article className="admin-shop-stat-card">
            <p className="admin-shop-stat-label">AVG. ORDER VALUE</p>
            <p className="admin-shop-stat-value">{formatMoney(stats.avgOrderValue)}</p>
          </article>
        </section>
      ) : null}

      <div className="admin-shop-main">
        <section className="admin-shop-panel" aria-label="Inventory">
          <div className="admin-shop-panel-head">
            <h2 className="admin-shop-panel-title">INVENTORY</h2>
            <input
              type="search"
              className="admin-shop-panel-search"
              placeholder="Filter…"
              value={inventorySearch}
              onChange={(event) => setInventorySearch(event.target.value)}
              aria-label="Filter inventory"
            />
          </div>
          <div
            className="admin-shop-status-filters"
            role="tablist"
            aria-label="Product status"
          >
            {(
              [
                { id: "all", label: "All", count: statusCounts.all },
                {
                  id: "published",
                  label: "Published",
                  count: statusCounts.published,
                },
                { id: "draft", label: "Draft", count: statusCounts.draft },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.id}
                className={`admin-shop-status-filter${statusFilter === tab.id ? " admin-shop-status-filter--active" : ""}`}
                onClick={() => setStatusFilter(tab.id)}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>
          <div className="admin-shop-inventory-list">
            {filteredInventory.length === 0 ? (
              <p className="admin-shop-empty">No products match your filter.</p>
            ) : (
              filteredInventory.map((row) => (
                <AdminShopInventoryRow
                  key={row.productId}
                  row={row}
                  canManage={canEditProducts}
                  onEdit={(item) => {
                    setModalError(null);
                    setEditingProduct(item);
                    setModalMode("edit");
                  }}
                />
              ))
            )}
          </div>
        </section>

        <section className="admin-shop-panel" aria-label="Recent orders">
          <div className="admin-shop-panel-head">
            <h2 className="admin-shop-panel-title">RECENT ORDERS</h2>
            <Link href="/dashboard/admin/shop/orders" className="admin-shop-view-all">
              VIEW ALL
            </Link>
          </div>

          <div className="admin-shop-orders-list">
            {recentOrders.map((order) => (
              <AdminShopOrderRow key={order.id} order={order} />
            ))}
          </div>

          <div className="admin-shop-fulfillment">
            <div className="admin-shop-fulfillment-head">
              <p className="admin-shop-fulfillment-label">TOTAL QUEUE STATUS</p>
              <div className="admin-shop-fulfillment-values">
                <span className="admin-shop-fulfillment-pct">{fulfillmentPercent}%</span>
                <span className="admin-shop-fulfillment-caption">FULFILLED</span>
              </div>
            </div>
            <div className="admin-shop-progress-track" aria-hidden>
              <div
                className="admin-shop-progress-fill"
                style={{ width: `${fulfillmentPercent}%` }}
              />
            </div>
          </div>
        </section>
      </div>

      {modalMode ? (
        <AdminShopProductModal
          mode={modalMode}
          product={editingProduct}
          saving={saving}
          deleting={deleting}
          error={modalError}
          onClose={() => {
            if (saving || deleting) return;
            setModalMode(null);
            setEditingProduct(null);
            setModalError(null);
          }}
          onSave={handleSaveProduct}
          onDelete={
            modalMode === "edit" && canEditProducts
              ? () => void handleDeleteProduct()
              : undefined
          }
        />
      ) : null}
    </div>
  );
}
