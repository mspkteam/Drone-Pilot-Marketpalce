"use client";

import Link from "next/link";
import { useId } from "react";
import {
  POST_PROJECT_OFF_PLATFORM_ACK_AFTER,
  POST_PROJECT_OFF_PLATFORM_ACK_BEFORE,
  POST_PROJECT_OFF_PLATFORM_ACK_LINK,
  TERMS_SCROLL_HINT,
} from "@/lib/client/post-project-constants";
import { cn } from "@/lib/utils";

type PostProjectTermsAcknowledgmentProps = {
  acknowledged: boolean;
  variant?: "review" | "modal";
  /** When false, checkbox is disabled until terms are scrolled to the end. */
  canAccept?: boolean;
  onOpenTerms?: () => void;
  onAcknowledgedChange?: (acknowledged: boolean) => void;
};

export function PostProjectTermsAcknowledgment({
  acknowledged,
  variant = "review",
  canAccept = true,
  onOpenTerms,
  onAcknowledgedChange,
}: PostProjectTermsAcknowledgmentProps) {
  const ackId = useId();
  const isReview = variant === "review";

  if (isReview) {
    return (
      <div className="client-post-project-terms-row">
        <button
          type="button"
          className={cn(
            "client-post-project-terms-checkbox",
            "client-post-project-terms-checkbox--opens-modal",
          )}
          onClick={() => onOpenTerms?.()}
          aria-label="Open terms and conditions"
        >
          <span
            className={cn(
              "client-post-project-terms-checkbox-indicator",
              acknowledged && "client-post-project-terms-checkbox-indicator--checked",
            )}
            aria-hidden
          />
          <span className="client-post-project-terms-checkbox-copy">
            {POST_PROJECT_OFF_PLATFORM_ACK_BEFORE}
            <span className="client-post-project-terms-link">
              {POST_PROJECT_OFF_PLATFORM_ACK_LINK}
            </span>
            {POST_PROJECT_OFF_PLATFORM_ACK_AFTER}
          </span>
        </button>
        <p className="client-post-project-terms-hint">
          Read the full{" "}
          <Link
            href="/terms"
            target="_blank"
            rel="noreferrer"
            className="client-post-project-terms-link"
          >
            {POST_PROJECT_OFF_PLATFORM_ACK_LINK}
          </Link>{" "}
          page anytime.
        </p>
      </div>
    );
  }

  return (
    <div className="client-post-project-terms-checkbox client-post-project-terms-checkbox--modal">
      <input
        id={ackId}
        type="checkbox"
        checked={acknowledged}
        disabled={!canAccept}
        onChange={(e) => onAcknowledgedChange?.(e.target.checked)}
      />
      <div className="client-post-project-terms-checkbox-copy">
        <label htmlFor={ackId}>
          {POST_PROJECT_OFF_PLATFORM_ACK_BEFORE}{" "}
        </label>
        {onOpenTerms ? (
          <button
            type="button"
            className="client-post-project-terms-link"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onOpenTerms();
            }}
          >
            {POST_PROJECT_OFF_PLATFORM_ACK_LINK}
          </button>
        ) : (
          <Link
            href="/terms"
            target="_blank"
            rel="noreferrer"
            className="client-post-project-terms-link"
          >
            {POST_PROJECT_OFF_PLATFORM_ACK_LINK}
          </Link>
        )}
        <label htmlFor={ackId}> {POST_PROJECT_OFF_PLATFORM_ACK_AFTER}</label>
        {!canAccept ? (
          <p className="client-post-project-terms-hint" role="status">
            {TERMS_SCROLL_HINT}
          </p>
        ) : null}
      </div>
    </div>
  );
}
