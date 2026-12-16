type PilotDeactivateModalProps = {
  open: boolean;
  submitting: boolean;
  graceDays: number;
  accountLabel?: "pilot" | "client";
  onCancel: () => void;
  onConfirm: () => void;
};

export function PilotDeactivateModal({
  open,
  submitting,
  graceDays,
  accountLabel = "pilot",
  onCancel,
  onConfirm,
}: PilotDeactivateModalProps) {
  if (!open) return null;

  const days = Math.max(1, Math.round(graceDays));

  return (
    <div className="pilot-settings-modal-backdrop" role="presentation">
      <div
        className="pilot-settings-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pilot-deactivate-title"
      >
        <h2 id="pilot-deactivate-title" className="pilot-settings-modal-title">
          Deactivate your account?
        </h2>
        <p className="pilot-settings-modal-text">
          This will deactivate your {accountLabel} account for {days} days. You
          can reactivate it by logging in again before the {days}-day period
          ends. After {days} days, the account will be permanently deleted.
        </p>
        <div className="pilot-settings-modal-actions">
          <button
            type="button"
            className="pilot-settings-btn-outline"
            onClick={onCancel}
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="pilot-settings-btn-danger"
            onClick={onConfirm}
            disabled={submitting}
          >
            {submitting ? "Processing…" : "Confirm Deactivation"}
          </button>
        </div>
      </div>
    </div>
  );
}
