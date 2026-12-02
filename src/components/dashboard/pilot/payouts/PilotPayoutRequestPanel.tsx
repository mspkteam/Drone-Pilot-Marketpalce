"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  PilotPayoutRequestItemDto,
  PilotPayoutRequestSummaryDto,
} from "@/types/pilot-payout";

function money(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
    }).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
}

export function PilotPayoutRequestPanel() {
  const [items, setItems] = useState<PilotPayoutRequestItemDto[]>([]);
  const [summary, setSummary] = useState<PilotPayoutRequestSummaryDto | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/pilot/payouts/request");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not load payout requests.");
        setItems([]);
        setSummary(null);
        return;
      }
      const nextItems = (data.items ?? []) as PilotPayoutRequestItemDto[];
      setItems(nextItems);
      setSummary(data.summary ?? null);
      setSelected(
        new Set(
          nextItems
            .filter((item) => !item.payoutRequestedAt)
            .map((item) => item.paymentId),
        ),
      );
    } catch {
      setError("Could not load payout requests.");
      setItems([]);
      setSummary(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const selectedTotal = useMemo(() => {
    return items
      .filter((item) => selected.has(item.paymentId) && !item.payoutRequestedAt)
      .reduce((sum, item) => sum + item.releasableNet, 0);
  }, [items, selected]);

  const currency = summary?.currency ?? items[0]?.currency ?? "USD";
  const requestable = items.filter((item) => !item.payoutRequestedAt);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function handleRequest() {
    const paymentIds = [...selected].filter((id) =>
      requestable.some((item) => item.paymentId === id),
    );
    if (paymentIds.length === 0) {
      setError("Select at least one payout amount to request.");
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/pilot/payouts/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentIds }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not submit payout request.");
        return;
      }
      setNotice(
        data.message ??
          `Requested ${money(selectedTotal, currency)}. An admin will release selected payouts.`,
      );
      await load();
    } catch {
      setError("Could not submit payout request.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <section className="pilot-payouts-panel" aria-label="Request payout">
        <h2 className="pilot-payouts-panel-title">Request payout</h2>
        <p className="pilot-payouts-hint">Loading held earnings…</p>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="pilot-payouts-panel" aria-label="Request payout">
        <h2 className="pilot-payouts-panel-title">Request payout</h2>
        <p className="pilot-payouts-text">
          When a completed job has funds held in escrow, you can request that amount
          here. An admin selects which requests to release under Commissions.
        </p>
        <p className="pilot-payouts-hint">No held completed earnings to request right now.</p>
      </section>
    );
  }

  return (
    <section className="pilot-payouts-panel" aria-label="Request payout">
      <h2 className="pilot-payouts-panel-title">Request payout</h2>
      <p className="pilot-payouts-text">
        Select the held amounts you want released. This notifies admins — funds still
        move through Stripe Connect when an admin runs the selected payouts.
      </p>

      {notice ? (
        <p className="pilot-payouts-banner" role="status">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p className="pilot-payouts-banner pilot-payouts-banner--error" role="alert">
          {error}
        </p>
      ) : null}

      {!summary?.connectReady ? (
        <p className="pilot-payouts-hint">
          Finish Stripe Connect above so admins can release your requested amounts.
        </p>
      ) : null}

      <ul className="pilot-payouts-request-list">
        {items.map((item) => {
          const id = `pilot-payout-${item.paymentId}`;
          const already = Boolean(item.payoutRequestedAt);
          return (
            <li key={item.paymentId}>
              <label
                htmlFor={id}
                className={`pilot-payouts-request-row${
                  already ? " pilot-payouts-request-row--requested" : ""
                }`}
              >
                <input
                  id={id}
                  type="checkbox"
                  checked={already || selected.has(item.paymentId)}
                  disabled={already || busy}
                  onChange={() => toggle(item.paymentId)}
                />
                <span className="pilot-payouts-request-copy">
                  <span className="pilot-payouts-request-title">{item.jobTitle}</span>
                  <span className="pilot-payouts-request-meta">
                    {already ? "Requested — waiting on admin" : "Ready to request"}
                  </span>
                </span>
                <span className="pilot-payouts-request-amount">
                  {money(item.releasableNet, item.currency)}
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      <div className="pilot-payouts-actions">
        <button
          type="button"
          className="pilot-payouts-btn-gold"
          disabled={busy || requestable.length === 0 || selectedTotal <= 0}
          onClick={() => void handleRequest()}
        >
          {busy
            ? "Submitting…"
            : `Request ${money(selectedTotal, currency)}`}
        </button>
        {summary && summary.alreadyRequestedCount > 0 ? (
          <span className="pilot-payouts-hint">
            {summary.alreadyRequestedCount} already requested (
            {money(summary.alreadyRequestedTotal, currency)})
          </span>
        ) : null}
      </div>
    </section>
  );
}
