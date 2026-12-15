"use client";

import { useEffect } from "react";
import { PostProjectTermsAcknowledgment } from "@/components/dashboard/client/post-project/PostProjectTermsAcknowledgment";
import { TermsLegalBody } from "@/components/marketing/terms/TermsLegalBody";
import { useTermsScrollGate } from "@/hooks/useTermsScrollGate";
import { TERMS_EFFECTIVE_DATE, TERMS_INTRO } from "@/lib/marketing/terms-content";

type PilotProposalTermsModalProps = {
  open: boolean;
  acknowledged: boolean;
  loading: boolean;
  onAcknowledgedChange: (acknowledged: boolean) => void;
  onCancel: () => void;
  onSubmit: () => void;
};

export function PilotProposalTermsModal({
  open,
  acknowledged,
  loading,
  onAcknowledgedChange,
  onCancel,
  onSubmit,
}: PilotProposalTermsModalProps) {
  const { reachedBottom, onScrollBody, bodyRef } = useTermsScrollGate(open);

  useEffect(() => {
    if (open && !reachedBottom && acknowledged) {
      onAcknowledgedChange(false);
    }
  }, [open, reachedBottom, acknowledged, onAcknowledgedChange]);

  if (!open) return null;

  return (
    <div
      className="pilot-submit-terms-backdrop"
      role="presentation"
      onClick={onCancel}
    >
      <div
        className="pilot-submit-terms-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pilot-proposal-terms-title"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="pilot-submit-terms-header">
          <h2 id="pilot-proposal-terms-title">Terms and Conditions of Use</h2>
          <p>Effective Date: {TERMS_EFFECTIVE_DATE}</p>
        </header>

        <div
          ref={bodyRef}
          className="pilot-submit-terms-body"
          onScroll={onScrollBody}
        >
          <p className="pilot-submit-terms-warn" role="note">
            Warning: All transactions, payments, and project communications must remain
            on Remote Air Service. Platform messaging is monitored. Leaving the platform
            forfeits RAS protections for incomplete work (clients) and nonpayment (pilots).
          </p>
          {TERMS_INTRO.map((parts, index) => (
            <p key={index}>{parts.map((part) => part.text).join("")}</p>
          ))}
          <TermsLegalBody headingLevel="h3" />
        </div>

        <PostProjectTermsAcknowledgment
          variant="modal"
          acknowledged={acknowledged}
          canAccept={reachedBottom}
          onAcknowledgedChange={onAcknowledgedChange}
        />

        <footer className="pilot-submit-terms-actions">
          <button type="button" disabled={loading} onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className="pilot-submit-terms-confirm"
            disabled={loading || !acknowledged || !reachedBottom}
            onClick={onSubmit}
          >
            {loading ? "Submitting…" : "Confirm & Submit"}
          </button>
        </footer>
      </div>
    </div>
  );
}
