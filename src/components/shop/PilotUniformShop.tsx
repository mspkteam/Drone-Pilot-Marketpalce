"use client";

import Image from "next/image";
import Link from "next/link";
import { Info, Plus, ShoppingCart } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { PhoneInput } from "@/components/ui/PhoneInput";
import {
  formatShopPrice,
  imageForVariant,
  mapProductForDisplay,
  resolveVariant,
  uniqueVariantValues,
  type ShopDisplayProduct,
} from "@/lib/pilot/shop-display-map";
import { UNIFORM_SHIPPING_FLAT_RATE } from "@/lib/shop/constants";
import type { UniformProductDto } from "@/types/shop";

type CartLine = { variantId: string; quantity: number };

export function PilotUniformShop() {
  const [products, setProducts] = useState<UniformProductDto[]>([]);
  const [shippingFlatRateUsd, setShippingFlatRateUsd] = useState(
    UNIFORM_SHIPPING_FLAT_RATE,
  );
  const [cart, setCart] = useState<CartLine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [previewVariantId, setPreviewVariantId] = useState<string | null>(null);
  const [shippingName, setShippingName] = useState("");
  const [shippingLine1, setShippingLine1] = useState("");
  const [shippingLine2, setShippingLine2] = useState("");
  const [shippingCity, setShippingCity] = useState("");
  const [shippingRegion, setShippingRegion] = useState("");
  const [shippingPostal, setShippingPostal] = useState("");
  const [shippingPhone, setShippingPhone] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [promoPreview, setPromoPreview] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/pilot/shop/products");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to load catalog.");
        setProducts([]);
      } else {
        setProducts(data.products ?? []);
        if (
          typeof data.shippingFlatRateUsd === "number" &&
          Number.isFinite(data.shippingFlatRateUsd)
        ) {
          setShippingFlatRateUsd(data.shippingFlatRateUsd);
        }
      }
    } catch {
      setError("Failed to load catalog.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const displayProducts = useMemo(
    () =>
      products
        .map(mapProductForDisplay)
        .filter((item): item is ShopDisplayProduct => item !== null),
    [products],
  );

  const variantIndex = useMemo(() => {
    const map = new Map<
      string,
      UniformProductDto["variants"][number] & {
        productName: string;
        productId: string;
      }
    >();
    for (const product of products) {
      for (const variant of product.variants) {
        map.set(variant.id, {
          ...variant,
          productName: product.name,
          productId: product.id,
        });
      }
    }
    return map;
  }, [products]);

  const cartDetails = useMemo(() => {
    return cart
      .map((line) => {
        const variant = variantIndex.get(line.variantId);
        if (!variant) return null;
        return { ...line, variant };
      })
      .filter(Boolean) as Array<{
      variantId: string;
      quantity: number;
      variant: UniformProductDto["variants"][number] & {
        productName: string;
        productId: string;
      };
    }>;
  }, [cart, variantIndex]);

  const subtotal = cartDetails.reduce(
    (sum, line) => sum + line.variant.price * line.quantity,
    0,
  );

  const cartPreviewSrc = useMemo(() => {
    // Only show cart media for the selected/added product — never a ghost
    // thumbnail from an unrelated catalog item when the cart is empty.
    if (previewVariantId) {
      return imageForVariant(previewVariantId, displayProducts);
    }
    if (cartDetails[0]) {
      return imageForVariant(cartDetails[0].variantId, displayProducts);
    }
    return "";
  }, [previewVariantId, cartDetails, displayProducts]);

  function addToCart(variantId: string) {
    setPreviewVariantId(variantId);
    setCart((prev) => {
      const existing = prev.find((line) => line.variantId === variantId);
      if (existing) {
        return prev.map((line) =>
          line.variantId === variantId
            ? { ...line, quantity: line.quantity + 1 }
            : line,
        );
      }
      return [...prev, { variantId, quantity: 1 }];
    });
  }

  function decrementQty(variantId: string) {
    setCart((prev) => {
      const existing = prev.find((line) => line.variantId === variantId);
      if (!existing) return prev;
      if (existing.quantity <= 1) {
        return prev.filter((line) => line.variantId !== variantId);
      }
      return prev.map((line) =>
        line.variantId === variantId
          ? { ...line, quantity: line.quantity - 1 }
          : line,
      );
    });
  }

  function incrementQty(variantId: string) {
    setCart((prev) =>
      prev.map((line) =>
        line.variantId === variantId
          ? { ...line, quantity: line.quantity + 1 }
          : line,
      ),
    );
  }

  function removeFromCart(variantId: string) {
    setCart((prev) => prev.filter((line) => line.variantId !== variantId));
  }

  const shippingEstimate = cartDetails.length > 0 ? shippingFlatRateUsd : 0;
  const orderTotalEstimate = subtotal + shippingEstimate;

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/pilot/shop/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart,
          shippingName,
          shippingLine1,
          shippingLine2: shippingLine2 || null,
          shippingCity,
          shippingRegion: shippingRegion || null,
          shippingPostal,
          shippingPhone: shippingPhone || null,
          promoCode: promoCode.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Checkout failed.");
      } else {
        setCart([]);
        setPromoCode("");
        setPromoPreview(null);
        setCheckoutOpen(false);
        window.location.href = `/dashboard/pilot/shop/orders/${data.order.id}`;
      }
    } catch {
      setError("Checkout failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="pilot-shop-page">
      <header className="pilot-shop-header pilot-shop-bracket-card">
        <p className="pilot-shop-eyebrow">BUSINESS / SHOP</p>
        <h1 className="pilot-shop-title">Uniform &amp; Insignia Shop</h1>
      </header>

      {error ? (
        <p className="pilot-shop-banner" role="alert">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="pilot-shop-loading">Loading catalog…</p>
      ) : displayProducts.length === 0 ? (
        <p className="pilot-shop-empty">
          No shop products are available yet. Check back after the catalog is seeded.
        </p>
      ) : (
        <>
          <div className="pilot-shop-layout">
            <ul className="pilot-shop-grid">
              {displayProducts.map((item) => (
                <PilotShopProductCard
                  key={item.productId}
                  item={item}
                  onAddToCart={addToCart}
                />
              ))}
            </ul>

            <aside className="pilot-shop-cart" aria-label="Shopping cart">
              <div className="pilot-shop-cart-media">
                {cartPreviewSrc ? (
                  <Image
                    src={cartPreviewSrc}
                    alt=""
                    width={220}
                    height={180}
                    className="pilot-shop-cart-image"
                  />
                ) : null}
              </div>
              <h2 className="pilot-shop-cart-head">CART</h2>

              {cartDetails.length === 0 ? (
                <p className="pilot-shop-cart-empty">Cart is empty.</p>
              ) : (
                <>
                  <ul className="pilot-shop-cart-items">
                    {cartDetails.map((line) => (
                      <li key={line.variantId} className="pilot-shop-cart-item">
                        <div className="pilot-shop-cart-item-main">
                          <span className="pilot-shop-cart-item-name">
                            {line.variant.productName}
                            {line.variant.label ? ` · ${line.variant.label}` : ""}
                          </span>
                          <div className="pilot-shop-cart-qty">
                            <button
                              type="button"
                              className="pilot-shop-cart-qty-btn"
                              aria-label="Decrease quantity"
                              onClick={() => decrementQty(line.variantId)}
                            >
                              −
                            </button>
                            <span className="pilot-shop-cart-qty-value">
                              {line.quantity}
                            </span>
                            <button
                              type="button"
                              className="pilot-shop-cart-qty-btn"
                              aria-label="Increase quantity"
                              onClick={() => incrementQty(line.variantId)}
                            >
                              +
                            </button>
                            <button
                              type="button"
                              className="pilot-shop-cart-remove"
                              onClick={() => removeFromCart(line.variantId)}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                        <span className="pilot-shop-cart-item-price">
                          {formatShopPrice(line.variant.price * line.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="pilot-shop-cart-subtotal">
                    <span className="pilot-shop-cart-subtotal-label">SUBTOTAL</span>
                    <span className="pilot-shop-cart-subtotal-value">
                      {formatShopPrice(subtotal)}
                    </span>
                  </div>
                  <div className="pilot-shop-cart-subtotal">
                    <span className="pilot-shop-cart-subtotal-label">SHIPPING</span>
                    <span className="pilot-shop-cart-subtotal-value">
                      {formatShopPrice(shippingEstimate)}
                    </span>
                  </div>
                  <div className="pilot-shop-cart-subtotal pilot-shop-cart-subtotal--total">
                    <span className="pilot-shop-cart-subtotal-label">EST. TOTAL</span>
                    <span className="pilot-shop-cart-subtotal-value">
                      {formatShopPrice(orderTotalEstimate)}
                    </span>
                  </div>

                  <div className="pilot-shop-cart-actions">
                    <button
                      type="button"
                      className="pilot-shop-checkout-btn"
                      onClick={() => setCheckoutOpen(true)}
                    >
                      <ShoppingCart size={16} aria-hidden />
                      Checkout
                    </button>
                  </div>
                </>
              )}

              <Link href="/dashboard/pilot/shop/orders" className="pilot-shop-orders-link">
                My orders →
              </Link>

              {checkoutOpen ? (
                <form onSubmit={(e) => void placeOrder(e)} className="pilot-shop-checkout-form">
                  <p className="pilot-shop-checkout-form-title">Shipping address</p>
                  <p className="pilot-shop-checkout-note">
                    Flat ${shippingFlatRateUsd} shipping is added at checkout
                    (separate from job escrow).
                  </p>
                  <div className="pilot-shop-field">
                    <label htmlFor="ship-name">Full name</label>
                    <input
                      id="ship-name"
                      value={shippingName}
                      onChange={(e) => setShippingName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="pilot-shop-field">
                    <label htmlFor="ship-line1">Address line 1</label>
                    <input
                      id="ship-line1"
                      value={shippingLine1}
                      onChange={(e) => setShippingLine1(e.target.value)}
                      required
                    />
                  </div>
                  <div className="pilot-shop-field">
                    <label htmlFor="ship-line2">Address line 2</label>
                    <input
                      id="ship-line2"
                      value={shippingLine2}
                      onChange={(e) => setShippingLine2(e.target.value)}
                    />
                  </div>
                  <div className="pilot-shop-field">
                    <label htmlFor="ship-city">City</label>
                    <input
                      id="ship-city"
                      value={shippingCity}
                      onChange={(e) => setShippingCity(e.target.value)}
                      required
                    />
                  </div>
                  <div className="pilot-shop-field">
                    <label htmlFor="ship-region">State / region</label>
                    <input
                      id="ship-region"
                      value={shippingRegion}
                      onChange={(e) => setShippingRegion(e.target.value)}
                    />
                  </div>
                  <div className="pilot-shop-field">
                    <label htmlFor="ship-postal">Postal code</label>
                    <input
                      id="ship-postal"
                      value={shippingPostal}
                      onChange={(e) => setShippingPostal(e.target.value)}
                      required
                    />
                  </div>
                  <div className="pilot-shop-field">
                    <label htmlFor="ship-phone">Phone</label>
                    <PhoneInput
                      id="ship-phone"
                      value={shippingPhone}
                      onChange={setShippingPhone}
                    />
                  </div>
                  <div className="pilot-shop-field">
                    <label htmlFor="ship-promo">Discount code</label>
                    <div className="pilot-shop-promo-row">
                      <input
                        id="ship-promo"
                        value={promoCode}
                        onChange={(e) => {
                          setPromoCode(e.target.value.toUpperCase());
                          setPromoPreview(null);
                        }}
                        placeholder="Optional"
                        autoComplete="off"
                      />
                      <button
                        type="button"
                        className="pilot-shop-cancel-btn"
                        disabled={submitting || !promoCode.trim()}
                        onClick={async () => {
                          setPromoPreview(null);
                          try {
                            const res = await fetch("/api/discounts/validate", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                code: promoCode,
                                scope: "shop",
                                amountUsd: subtotal,
                                productIds: [
                                  ...new Set(
                                    cartDetails.map((line) => line.variant.productId),
                                  ),
                                ],
                              }),
                            });
                            const data = await res.json();
                            if (!res.ok) {
                              setPromoPreview(data.error ?? "Invalid code.");
                              return;
                            }
                            setPromoPreview(
                              data.discountUsd != null
                                ? `Saves $${Number(data.discountUsd).toFixed(2)} on merchandise`
                                : "Code applies at checkout",
                            );
                          } catch {
                            setPromoPreview("Could not validate code.");
                          }
                        }}
                      >
                        Apply
                      </button>
                    </div>
                    {promoPreview ? (
                      <p className="pilot-shop-promo-hint">{promoPreview}</p>
                    ) : null}
                  </div>
                  <div className="pilot-shop-form-actions">
                    <button type="submit" className="pilot-shop-place-btn" disabled={submitting}>
                      {submitting ? "Placing…" : "Place order"}
                    </button>
                    <button
                      type="button"
                      className="pilot-shop-cancel-btn"
                      onClick={() => setCheckoutOpen(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : null}
            </aside>
          </div>

          <div className="pilot-shop-rules" role="note">
            <Info size={30} aria-hidden className="pilot-shop-rules-icon" />
            <div>
              <p className="pilot-shop-rules-title">Uniform product rules added</p>
              <p className="pilot-shop-rules-copy">
                Captain-only product lock, separately purchased epaulettes/wings, and instructor
                student items are now clear,
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function PilotShopProductCard({
  item,
  onAddToCart,
}: {
  item: ShopDisplayProduct;
  onAddToCart: (variantId: string) => void;
}) {
  const sizes = uniqueVariantValues(item.variants, "size");
  const colors = uniqueVariantValues(item.variants, "color");
  const [configuring, setConfiguring] = useState(false);
  const [selectedSize, setSelectedSize] = useState<string | null>(sizes[0] ?? null);
  const [selectedColor, setSelectedColor] = useState<string | null>(colors[0] ?? null);

  const selectedVariant =
    resolveVariant(item.variants, selectedSize, selectedColor) ?? item.variant;

  const locked = !item.eligible;
  const showOptions = item.configurable && configuring && !locked;
  const outOfStock = selectedVariant.stockQuantity < 1;

  function handlePrimaryAction() {
    if (locked || outOfStock) return;
    if (item.configurable && !configuring) {
      setConfiguring(true);
      return;
    }
    onAddToCart(selectedVariant.id);
  }

  const ctaLabel = item.configurable && !configuring ? "Configure Polo" : "ADD";

  return (
    <li
      className={`pilot-shop-card pilot-shop-bracket-card${locked ? " is-locked" : ""}`}
    >
      <div className="pilot-shop-card-media">
        {item.lockLabel ? (
          <span className="pilot-shop-lock-badge">{item.lockLabel}</span>
        ) : null}
        {item.imageSrc ? (
          <Image
            src={item.imageSrc}
            alt=""
            width={220}
            height={180}
            className="pilot-shop-card-image"
          />
        ) : null}
      </div>

      <span className="pilot-shop-card-badge">{item.category}</span>
      <h2 className="pilot-shop-card-name">{item.name}</h2>
      {item.configurable && item.description ? (
        <p className="pilot-shop-card-desc">{item.description}</p>
      ) : null}

      {showOptions && sizes.length > 0 ? (
        <div className="pilot-shop-option-group">
          <span className="pilot-shop-option-label">Size</span>
          <div className="pilot-shop-option-buttons">
            {sizes.map((size) => (
              <button
                key={size}
                type="button"
                className={`pilot-shop-option-btn${selectedSize === size ? " is-active" : ""}`}
                onClick={() => setSelectedSize(size)}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {showOptions && colors.length > 0 ? (
        <div className="pilot-shop-option-group">
          <span className="pilot-shop-option-label">Color</span>
          <div className="pilot-shop-option-buttons">
            {colors.map((color) => (
              <button
                key={color}
                type="button"
                className={`pilot-shop-option-btn${selectedColor === color ? " is-active" : ""}`}
                onClick={() => setSelectedColor(color)}
              >
                {color}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="pilot-shop-card-footer">
        <span className="pilot-shop-card-price">
          {formatShopPrice(selectedVariant.price)}
        </span>
        <button
          type="button"
          className="pilot-shop-add-btn"
          disabled={locked || outOfStock}
          onClick={handlePrimaryAction}
        >
          {item.configurable && !configuring ? null : <Plus size={12} aria-hidden />}
          {ctaLabel}
        </button>
      </div>
    </li>
  );
}
