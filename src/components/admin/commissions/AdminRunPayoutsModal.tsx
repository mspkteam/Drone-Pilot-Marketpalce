"use client";

import { useEffect, useMemo, useState } from "react";
import { DEFAULT_COMMISSION_RATE } from "@/lib/commission/constants";
import type { AdminEligiblePayoutItemDto } from "@/types/pilot-payout";

type AdminRunPayoutsModalProps = {
  onClose: () => void;
  onConfirm: (paymentIds: string[]) => void | Promise<void>;
  pendingMessage: string | null;
  busy?: boolean;
};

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

export function AdminRunPayoutsModal({
  onClose,
  onConfirm,
  pendingMessage,
  busy = false,
}: AdminRunPayoutsModalProps) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [payouts, setPayouts] = useState<AdminEligiblePayoutItemDto[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    fetch("/api/admin/payments/release")
      .then(async (res) => {
        const data = (await res.json()) as {
          payouts?: AdminEligiblePayoutItemDto[];
          error?: string;
        };
        if (!res.ok) {
          throw new Error(data.error ?? "Could not load eligible payouts.");
        }
        if (cancelled) return;
        const rows = data.payouts ?? [];
        setPayouts(rows);
        // Prefer pilot-requested rows; otherwise pre-select all held so admin can act.
        const requested = rows.filter((row) => row.payoutRequestedAt);
        const initial = requested.length > 0 ? requested : rows;
        setSelected(new Set(initial.map((row) => row.paymentId)));
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(
          err instanceof Error ? err.message : "Could not load eligible payouts.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedRows = useMemo(
    () => payouts.filter((row) => selected.has(row.paymentId)),
    [payouts, selected],
  );
  const selectedTotal = selectedRows.reduce(
    (sum, row) => sum + row.releasableNet,
    0,
  );
  const currency = payouts[0]?.currency ?? "USD";

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectRequested() {
    setSelected(
      new Set(
        payouts
          .filter((row) => row.payoutRequestedAt)
          .map((row) => row.paymentId),
      ),
    );
  }

  function clearSelection() {
    setSelected(new Set());
  }

  return (
    <div
      className="admin-commissions-modal-backdrop"
      role="presentation"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        className="admin-commissions-modal admin-commissions-modal--wide"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-run-payouts-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="admin-commissions-modal-head">
          <h2 id="admin-run-payouts-title" className="admin-commissions-modal-title">
            Run selected payouts
          </h2>
        </div>
        <div className="admin-commissions-modal-body">
          <p>
            Release only payouts the pilot has requested. Platform keeps{" "}
            {Math.round(DEFAULT_COMMISSION_RATE * 100)}% commission. Held jobs
            without a request stay in escrow until the pilot asks.
          </p>

          {loading ? (
            <p className="admin-commissions-loading" role="status">
              Loading eligible payouts…
            </p>
          ) : null}

          {loadError ? (
            <p
              className="admin-commissions-banner admin-commissions-banner--error"
              role="alert"
            >
              {loadError}
            </p>
          ) : null}

          {!loading && !loadError && payouts.length === 0 ? (
            <p
              className="admin-commissions-banner admin-commissions-banner--info"
              role="status"
            >
              No held completed escrow right now. Pilots request release under
              Payouts after the job is completed.
            </p>
          ) : null}

          {!loading && payouts.length > 0 ? (
            <>
              <div className="admin-commissions-payout-toolbar">
                <button
                  type="button"
                  className="admin-commissions-ledger-btn"
                  disabled={busy || payouts.length === 0}
                  onClick={() =>
                    setSelected(new Set(payouts.map((row) => row.paymentId)))
                  }
                >
                  Select all held
                </button>
                <button
                  type="button"
                  className="admin-commissions-ledger-btn"
                  disabled={busy || !payouts.some((row) => row.payoutRequestedAt)}
                  onClick={selectRequested}
                >
                  Select requested
                </button>
                <button
                  type="button"
                  className="admin-commissions-ledger-btn"
                  disabled={busy || selected.size === 0}
                  onClick={clearSelection}
                >
                  Clear
                </button>
                <span className="admin-commissions-payout-toolbar-sum">
                  {selected.size} selected · {money(selectedTotal, currency)}
                </span>
              </div>

              <ul className="admin-commissions-payout-list" aria-label="Eligible payouts">
                {payouts.map((row) => {
                  const id = `payout-${row.paymentId}`;
                  const requested = Boolean(row.payoutRequestedAt);
                  const checked = selected.has(row.paymentId);
                  return (
                    <li key={row.paymentId}>
                      <label
                        htmlFor={id}
                        className={`admin-commissions-payout-row${
                          checked ? " admin-commissions-payout-row--selected" : ""
                        }`}
                      >
                        <input
                          id={id}
                          type="checkbox"
                          checked={checked}
                          disabled={busy}
                          onChange={() => toggle(row.paymentId)}
                        />
                        <span className="admin-commissions-payout-copy">
                          <span className="admin-commissions-payout-title">
                            {row.missionTitle}
                          </span>
                          <span className="admin-commissions-payout-meta">
                            {row.pilotName} · {row.clientName}
                            {requested
                              ? " · Requested by pilot"
                              : " · Not requested (admin can still release)"}
                            {!row.connectReady ? " · Connect incomplete" : ""}
                          </span>
                        </span>
                        <span className="admin-commissions-payout-amount">
                          {money(row.releasableNet, row.currency)}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : null}

          {pendingMessage ? (
            <p
              className="admin-commissions-banner admin-commissions-banner--info"
              role="status"
              style={{ marginTop: "1rem" }}
            >
              {pendingMessage}
            </p>
          ) : null}
        </div>
        <div className="admin-commissions-modal-foot">
          <button
            type="button"
            className="admin-commissions-ledger-btn"
            disabled={busy}
            onClick={onClose}
          >
            {pendingMessage ? "Close" : "Cancel"}
          </button>
          <button
            type="button"
            className="admin-commissions-btn-run"
            disabled={busy || loading || selected.size === 0}
            onClick={() => {
              void onConfirm([...selected]);
            }}
          >
            {busy ? "Running…" : `Release ${selected.size || ""}`.trim()}
          </button>
        </div>
      </div>
    </div>
  );
}
