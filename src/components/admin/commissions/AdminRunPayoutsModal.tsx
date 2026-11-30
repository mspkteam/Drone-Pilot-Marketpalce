"use client";

import { DEFAULT_COMMISSION_RATE } from "@/lib/commission/constants";

type AdminRunPayoutsModalProps = {
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  pendingMessage: string | null;
  busy?: boolean;
};

export function AdminRunPayoutsModal({
  onClose,
  onConfirm,
  pendingMessage,
  busy = false,
}: AdminRunPayoutsModalProps) {
  return (
    <div
      className="admin-commissions-modal-backdrop"
      role="presentation"
      onClick={() => {
        if (!busy) onClose();
      }}
    >
      <div
        className="admin-commissions-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-run-payouts-title"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="admin-commissions-modal-head">
          <h2 id="admin-run-payouts-title" className="admin-commissions-modal-title">
            Run pending payouts?
          </h2>
        </div>
        <div className="admin-commissions-modal-body">
          <p>
            This will process eligible pilot payouts after the fixed{" "}
            {Math.round(DEFAULT_COMMISSION_RATE * 100)}% platform commission has
            been deducted. Completes held escrow for finished bookings and due
            auto-releases.
          </p>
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
            disabled={busy}
            onClick={() => {
              void onConfirm();
            }}
          >
            {busy ? "Running…" : "Confirm Run"}
          </button>
        </div>
      </div>
    </div>
  );
}
