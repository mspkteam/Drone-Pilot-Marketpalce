"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DISCOUNT_SCOPE_LABELS,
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
  maxRedemptions: null,
  active: true,
};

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

  useEffect(() => {
    void load();
  }, [load]);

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
      <header className="admin-discount-hero">
        <p className="admin-discount-eyebrow">Commerce</p>
        <h1 className="admin-discount-title">Discount Codes</h1>
        <p className="admin-discount-lead">
          Create codes for membership, Fast Forward upgrades, instructor
          add-ons, Uniform Shop, or all eligible purchases. Checkout apply
          wiring follows once codes are defined here.
        </p>
      </header>

      <section className="admin-discount-panel">
        <h2 className="admin-discount-panel-title">
          {editingId ? "Edit code" : "Create code"}
        </h2>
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

          <fieldset className="admin-discount-fieldset">
            <legend>Discount type</legend>
            <div className="admin-discount-type-row">
              {(["percent", "fixed"] as DiscountType[]).map((type) => (
                <button
                  key={type}
                  type="button"
                  className={`admin-discount-chip${form.discountType === type ? " admin-discount-chip--on" : ""}`}
                  onClick={() => setForm((f) => ({ ...f, discountType: type }))}
                  disabled={saving}
                >
                  {type === "percent" ? "Percent off" : "Fixed $ off"}
                </button>
              ))}
            </div>
            {form.discountType === "percent" ? (
              <label className="admin-discount-field">
                <span>Percent off</span>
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
                      percentOff: e.target.value === "" ? null : Number(e.target.value),
                    }))
                  }
                  disabled={saving}
                />
              </label>
            ) : (
              <label className="admin-discount-field">
                <span>Amount off (USD)</span>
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
                        e.target.value === "" ? null : Number(e.target.value),
                    }))
                  }
                  disabled={saving}
                />
              </label>
            )}
          </fieldset>

          <fieldset className="admin-discount-fieldset">
            <legend>Applies to</legend>
            <div className="admin-discount-scopes">
              {DISCOUNT_SCOPES.map((scope) => (
                <label key={scope} className="admin-discount-check">
                  <input
                    type="checkbox"
                    checked={form.appliesTo.includes(scope)}
                    onChange={() => toggleScope(scope)}
                    disabled={saving}
                  />
                  <span>{DISCOUNT_SCOPE_LABELS[scope]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="admin-discount-fields">
            <label className="admin-discount-field">
              <span>Max redemptions (optional)</span>
              <input
                type="number"
                min={1}
                step={1}
                value={form.maxRedemptions ?? ""}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    maxRedemptions:
                      e.target.value === "" ? null : Number(e.target.value),
                  }))
                }
                disabled={saving}
              />
            </label>
            <label className="admin-discount-field admin-discount-field--toggle">
              <span>Active</span>
              <input
                type="checkbox"
                checked={form.active !== false}
                onChange={(e) =>
                  setForm((f) => ({ ...f, active: e.target.checked }))
                }
                disabled={saving}
              />
            </label>
          </div>

          <label className="admin-discount-field">
            <span>Note (optional)</span>
            <textarea
              rows={2}
              value={form.note ?? ""}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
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
      </section>

      <section className="admin-discount-panel">
        <h2 className="admin-discount-panel-title">Existing codes</h2>
        {loading ? (
          <p className="admin-discount-muted">Loading…</p>
        ) : error ? (
          <p className="admin-discount-alert" role="alert">
            {error}
          </p>
        ) : codes.length === 0 ? (
          <p className="admin-discount-muted">No discount codes yet.</p>
        ) : (
          <ul className="admin-discount-list">
            {codes.map((code) => (
              <li key={code.id} className="admin-discount-card">
                <div className="admin-discount-card-top">
                  <div>
                    <p className="admin-discount-code">{code.code}</p>
                    <p className="admin-discount-meta">
                      {formatDiscount(code)} · {scopeSummary(code.appliesTo)}
                    </p>
                    {code.label ? (
                      <p className="admin-discount-muted">{code.label}</p>
                    ) : null}
                  </div>
                  <span
                    className={`admin-discount-status${code.active ? " admin-discount-status--on" : ""}`}
                  >
                    {code.active ? "Active" : "Off"}
                  </span>
                </div>
                <p className="admin-discount-meta">
                  Used {code.redemptionCount}
                  {code.maxRedemptions != null
                    ? ` / ${code.maxRedemptions}`
                    : ""}{" "}
                  redemptions
                </p>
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
      </section>
    </div>
  );
}
