"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DISCOUNT_SCOPE_LABELS,
  DISCOUNT_SCOPE_OPTIONS,
  DISCOUNT_SCOPES,
  type DiscountCodeCreateInput,
  type DiscountCodeDto,
  type DiscountScope,
  type DiscountType,
} from "@/types/discount-codes";

const EMPTY_FORM: DiscountCodeCreateInput = {
  code: "",
  label: "",
  note: "",
  discountType: "percent",
  percentOff: 10,
  amountOffUsd: null,
  appliesTo: ["membership"],
  productIds: [],
  maxRedemptions: null,
  startsAt: null,
  endsAt: null,
  active: true,
};

type ShopProductOption = { id: string; name: string };

function formatDiscount(code: DiscountCodeDto): string {
  if (code.discountType === "fixed") {
    return `$${Number(code.amountOffUsd ?? 0).toFixed(2)} off`;
  }
  return `${Number(code.percentOff ?? 0)}% off`;
}

function scopeSummary(scopes: DiscountScope[]): string {
  if (scopes.includes("all")) return DISCOUNT_SCOPE_LABELS.all;
  return scopes.map((s) => DISCOUNT_SCOPE_LABELS[s]).join(" · ");
}

export function AdminDiscountCodesPortal() {
  const [codes, setCodes] = useState<DiscountCodeDto[]>([]);
  const [products, setProducts] = useState<ShopProductOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<DiscountCodeCreateInput>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/discount-codes");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to load discount codes.");
        setCodes([]);
      } else {
        setCodes(data.codes ?? []);
      }
    } catch {
      setError("Failed to load discount codes.");
      setCodes([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadProducts = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/shop/products");
      const data = await res.json();
      if (!res.ok) return;
      const rows = (data.products ?? []) as Array<{ id: string; name: string }>;
      setProducts(rows.map((p) => ({ id: p.id, name: p.name })));
    } catch {
      /* optional picker */
    }
  }, []);

  useEffect(() => {
    void load();
    void loadProducts();
  }, [load, loadProducts]);

  function toDatetimeLocal(iso: string | null | undefined): string {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function fromDatetimeLocal(value: string): string | null {
    if (!value.trim()) return null;
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    return d.toISOString();
  }

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setFormError(null);
  }

  function startEdit(code: DiscountCodeDto) {
    setEditingId(code.id);
    setForm({
      code: code.code,
      label: code.label ?? "",
      note: code.note ?? "",
      discountType: code.discountType,
      percentOff: code.percentOff,
      amountOffUsd: code.amountOffUsd,
      appliesTo: [...code.appliesTo],
      productIds: [...code.productIds],
      maxRedemptions: code.maxRedemptions,
      startsAt: code.startsAt,
      endsAt: code.endsAt,
      active: code.active,
    });
    setFormError(null);
  }

  function toggleScope(scope: DiscountScope) {
    setForm((prev) => {
      if (scope === "all") {
        return { ...prev, appliesTo: ["all"] };
      }
      const withoutAll = prev.appliesTo.filter((s) => s !== "all");
      const next = withoutAll.includes(scope)
        ? withoutAll.filter((s) => s !== scope)
        : [...withoutAll, scope];
      return { ...prev, appliesTo: next.length ? next : ["membership"] };
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const payload: DiscountCodeCreateInput = {
        ...form,
        label: form.label?.trim() || null,
        note: form.note?.trim() || null,
        productIds: form.appliesTo.includes("shop") ? form.productIds ?? [] : [],
        startsAt: form.startsAt || null,
        endsAt: form.endsAt || null,
        maxRedemptions:
          form.maxRedemptions == null || Number.isNaN(Number(form.maxRedemptions))
            ? null
            : Number(form.maxRedemptions),
      };
      const res = await fetch(
        editingId
          ? `/api/admin/discount-codes/${editingId}`
          : "/api/admin/discount-codes",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error ?? "Could not save discount code.");
        return;
      }
      resetForm();
      await load();
    } catch {
      setFormError("Could not save discount code.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Delete this discount code?")) return;
    const res = await fetch(`/api/admin/discount-codes/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Failed to delete code.");
      return;
    }
    if (editingId === id) resetForm();
    await load();
  }

  async function toggleActive(code: DiscountCodeDto) {
    const res = await fetch(`/api/admin/discount-codes/${code.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !code.active }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Failed to update status.");
      return;
    }
    await load();
  }

  return (
    <div className="admin-discount-page">
      <section
        className="admin-discount-hero admin-ops-bracket-card"
        aria-label="Discount codes"
      >
        <div className="admin-ops-hero-glow" aria-hidden />
        <div className="admin-discount-hero-inner">
          <div className="admin-discount-hero-copy">
            <p className="admin-ops-eyebrow">COMMERCE</p>
            <h1 className="admin-discount-hero-title">Discount Codes</h1>
            <p className="admin-discount-hero-desc">
              Promo codes for membership, Fast Forward, instructor add-on, and
              Uniform Shop. Pilots enter a code at checkout.
            </p>
          </div>
        </div>
      </section>

      <section className="admin-discount-panel admin-ops-bracket-card">
        <div className="admin-discount-panel-head">
          <h2 className="admin-discount-panel-title">Code directory</h2>
          <p className="admin-discount-panel-note">
            {loading ? "Loading…" : `${codes.length} on file`}
          </p>
        </div>

        {loading ? (
          <p className="admin-discount-loading">Loading discount codes…</p>
        ) : error ? (
          <p className="admin-discount-alert" role="alert">
            {error}
          </p>
        ) : codes.length === 0 ? (
          <p className="admin-discount-muted">
            No discount codes yet. Add one below to start a campaign.
          </p>
        ) : (
          <ul className="admin-discount-list">
            {codes.map((code) => (
              <li key={code.id} className="admin-discount-card">
                <div className="admin-discount-card-main">
                  <div className="admin-discount-card-top">
                    <p className="admin-discount-code">{code.code}</p>
                    <span
                      className={`admin-discount-status${code.active ? " admin-discount-status--on" : ""}`}
                    >
                      {code.active ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <p className="admin-discount-meta">
                    {formatDiscount(code)} · {scopeSummary(code.appliesTo)}
                    {code.label ? ` · ${code.label}` : ""}
                  </p>
                  <p className="admin-discount-meta">
                    Used {code.redemptionCount}
                    {code.maxRedemptions != null
                      ? ` / ${code.maxRedemptions}`
                      : ""}{" "}
                    redemptions
                  </p>
                </div>
                <div className="admin-discount-card-actions">
                  <button
                    type="button"
                    className="admin-discount-btn admin-discount-btn--mute"
                    onClick={() => startEdit(code)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="admin-discount-btn admin-discount-btn--mute"
                    onClick={() => void toggleActive(code)}
                  >
                    {code.active ? "Deactivate" : "Activate"}
                  </button>
                  <button
                    type="button"
                    className="admin-discount-btn admin-discount-btn--danger"
                    onClick={() => void handleDelete(code.id)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="admin-discount-form-divider">
        <div className="admin-discount-panel-head">
          <h2 className="admin-discount-panel-title">
            {editingId ? "Edit code" : "Add code"}
          </h2>
          {editingId ? (
            <p className="admin-discount-panel-note">Updating existing promo</p>
          ) : null}
        </div>
        <form className="admin-discount-form" onSubmit={handleSubmit}>
          {formError ? (
            <p className="admin-discount-alert" role="alert">
              {formError}
            </p>
          ) : null}

          <div className="admin-discount-fields">
            <label className="admin-discount-field">
              <span>Code</span>
              <input
                required
                value={form.code}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    code: e.target.value.toUpperCase(),
                  }))
                }
                placeholder="RAS-LAUNCH10"
                autoComplete="off"
                disabled={saving}
              />
            </label>
            <label className="admin-discount-field">
              <span>Label (internal)</span>
              <input
                value={form.label ?? ""}
                onChange={(e) =>
                  setForm((f) => ({ ...f, label: e.target.value }))
                }
                placeholder="Launch promo"
                disabled={saving}
              />
            </label>
          </div>

          <div className="admin-discount-section">
            <p className="admin-discount-section-label">Discount</p>
            <div className="admin-discount-type-block">
              <div
                className="admin-discount-segment"
                role="group"
                aria-label="Discount type"
              >
                {(["percent", "fixed"] as DiscountType[]).map((type) => (
                  <button
                    key={type}
                    type="button"
                    className={`admin-discount-segment-btn${form.discountType === type ? " admin-discount-segment-btn--on" : ""}`}
                    onClick={() =>
                      setForm((f) => ({ ...f, discountType: type }))
                    }
                    disabled={saving}
                    aria-pressed={form.discountType === type}
                  >
                    {type === "percent" ? "Percent" : "Fixed $"}
                  </button>
                ))}
              </div>
              {form.discountType === "percent" ? (
                <label className="admin-discount-field admin-discount-field--value">
                  <span>Percent off</span>
                  <div className="admin-discount-input-affix">
                    <input
                      type="number"
                      min={1}
                      max={100}
                      step={1}
                      required
                      value={form.percentOff ?? ""}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          percentOff:
                            e.target.value === ""
                              ? null
                              : Number(e.target.value),
                        }))
                      }
                      disabled={saving}
                    />
                    <span className="admin-discount-affix" aria-hidden>
                      %
                    </span>
                  </div>
                </label>
              ) : (
                <label className="admin-discount-field admin-discount-field--value">
                  <span>Amount off</span>
                  <div className="admin-discount-input-affix admin-discount-input-affix--prefix">
                    <span className="admin-discount-affix" aria-hidden>
                      $
                    </span>
                    <input
                      type="number"
                      min={0.01}
                      step={0.01}
                      required
                      value={form.amountOffUsd ?? ""}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          amountOffUsd:
                            e.target.value === ""
                              ? null
                              : Number(e.target.value),
                        }))
                      }
                      disabled={saving}
                    />
                  </div>
                </label>
              )}
            </div>
          </div>

          <fieldset className="admin-discount-section">
            <legend className="admin-discount-section-label">Applies to</legend>
            <div className="admin-discount-scope-grid">
              {DISCOUNT_SCOPES.map((scope) => {
                const on = form.appliesTo.includes(scope);
                const opt = DISCOUNT_SCOPE_OPTIONS[scope];
                return (
                  <label
                    key={scope}
                    className={`admin-discount-scope${on ? " admin-discount-scope--on" : ""}`}
                  >
                    <input
                      type="checkbox"
                      className="admin-discount-scope-input"
                      checked={on}
                      onChange={() => toggleScope(scope)}
                      disabled={saving}
                    />
                    <span className="admin-discount-scope-mark" aria-hidden />
                    <span className="admin-discount-scope-copy">
                      <span className="admin-discount-scope-title">
                        {opt.title}
                      </span>
                      {opt.hint ? (
                        <span className="admin-discount-scope-hint">
                          {opt.hint}
                        </span>
                      ) : null}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {form.appliesTo.includes("shop") && products.length > 0 ? (
            <fieldset className="admin-discount-section">
              <legend className="admin-discount-section-label">
                Shop products
              </legend>
              <p className="admin-discount-muted">
                Leave all unchecked to apply to every Uniform Shop product.
              </p>
              <div className="admin-discount-scope-grid">
                {products.map((product) => {
                  const checked = (form.productIds ?? []).includes(product.id);
                  return (
                    <label
                      key={product.id}
                      className={`admin-discount-scope${checked ? " admin-discount-scope--on" : ""}`}
                    >
                      <input
                        type="checkbox"
                        className="admin-discount-scope-input"
                        checked={checked}
                        disabled={saving}
                        onChange={() =>
                          setForm((prev) => {
                            const current = prev.productIds ?? [];
                            return {
                              ...prev,
                              productIds: checked
                                ? current.filter((id) => id !== product.id)
                                : [...current, product.id],
                            };
                          })
                        }
                      />
                      <span className="admin-discount-scope-mark" aria-hidden />
                      <span className="admin-discount-scope-text">
                        {product.name}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ) : null}

          <div className="admin-discount-section">
            <p className="admin-discount-section-label">Schedule & limits</p>
            <div className="admin-discount-fields">
              <label className="admin-discount-field">
                <span>Starts</span>
                <input
                  type="datetime-local"
                  className="admin-discount-datetime"
                  value={toDatetimeLocal(form.startsAt)}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      startsAt: fromDatetimeLocal(e.target.value),
                    }))
                  }
                  disabled={saving}
                />
              </label>
              <label className="admin-discount-field">
                <span>Ends</span>
                <input
                  type="datetime-local"
                  className="admin-discount-datetime"
                  value={toDatetimeLocal(form.endsAt)}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      endsAt: fromDatetimeLocal(e.target.value),
                    }))
                  }
                  disabled={saving}
                />
              </label>
              <label className="admin-discount-field">
                <span>Max redemptions</span>
                <input
                  type="number"
                  min={1}
                  step={1}
                  placeholder="Unlimited"
                  value={form.maxRedemptions ?? ""}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      maxRedemptions:
                        e.target.value === ""
                          ? null
                          : Number(e.target.value),
                    }))
                  }
                  disabled={saving}
                />
              </label>
              <label
                className={`admin-discount-scope admin-discount-scope--active${form.active !== false ? " admin-discount-scope--on" : ""}`}
              >
                <input
                  type="checkbox"
                  className="admin-discount-scope-input"
                  checked={form.active !== false}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, active: e.target.checked }))
                  }
                  disabled={saving}
                />
                <span className="admin-discount-scope-mark" aria-hidden />
                <span className="admin-discount-scope-text">
                  Active — available at checkout
                </span>
              </label>
            </div>
          </div>

          <label className="admin-discount-field">
            <span>Note</span>
            <textarea
              rows={2}
              placeholder="Internal note (optional)"
              value={form.note ?? ""}
              onChange={(e) =>
                setForm((f) => ({ ...f, note: e.target.value }))
              }
              disabled={saving}
            />
          </label>

          <div className="admin-discount-actions">
            {editingId ? (
              <button
                type="button"
                className="admin-discount-btn admin-discount-btn--mute"
                onClick={resetForm}
                disabled={saving}
              >
                Cancel edit
              </button>
            ) : null}
            <button
              type="submit"
              className="admin-discount-btn admin-discount-btn--gold"
              disabled={saving}
            >
              {saving
                ? "Saving…"
                : editingId
                  ? "Update code"
                  : "Create code"}
            </button>
          </div>
        </form>
        </div>
      </section>
    </div>
  );
}
