"use client";

import {
  EmbeddedCheckout,
  EmbeddedCheckoutProvider,
} from "@stripe/react-stripe-js";
import { loadStripe, type Stripe } from "@stripe/stripe-js";
import { useCallback, useMemo, useState } from "react";
import "@/styles/stripe-embedded.css";

let stripePromise: Promise<Stripe | null> | null = null;
let stripePromiseKey: string | null = null;

function getStripePromise(publishableKey: string) {
  if (!stripePromise || stripePromiseKey !== publishableKey) {
    stripePromiseKey = publishableKey;
    stripePromise = loadStripe(publishableKey);
  }
  return stripePromise;
}

type StripeEmbeddedCheckoutProps = {
  clientSecret: string;
  publishableKey: string;
  onComplete?: () => void;
  className?: string;
};

/**
 * Stripe Embedded Checkout page (ui_mode: embedded_page) — quickstart pattern.
 * Uses fetchClientSecret so Stripe.js mounts via createEmbeddedCheckoutPage.
 */
export function StripeEmbeddedCheckout({
  clientSecret,
  publishableKey,
  onComplete,
  className,
}: StripeEmbeddedCheckoutProps) {
  const stripe = useMemo(
    () => getStripePromise(publishableKey),
    [publishableKey],
  );

  const fetchClientSecret = useCallback(async () => clientSecret, [clientSecret]);

  const options = useMemo(
    () => ({
      fetchClientSecret,
      onComplete,
    }),
    [fetchClientSecret, onComplete],
  );

  return (
    <div className={className ?? "stripe-embedded-checkout"}>
      <EmbeddedCheckoutProvider stripe={stripe} options={options}>
        <EmbeddedCheckout />
      </EmbeddedCheckoutProvider>
    </div>
  );
}

type StripeCheckoutPanelProps = {
  clientSecret: string | null;
  publishableKey: string | null;
  sessionId?: string | null;
  title?: string;
  onClose: () => void;
  onComplete?: () => void;
};

/**
 * Full-viewport overlay hosting Embedded Checkout (no hosted checkout.stripe.com).
 */
export function StripeCheckoutPanel({
  clientSecret,
  publishableKey,
  sessionId,
  title = "Secure payment",
  onClose,
  onComplete,
}: StripeCheckoutPanelProps) {
  const [completing, setCompleting] = useState(false);

  if (!clientSecret || !publishableKey) return null;

  const handleComplete = async () => {
    setCompleting(true);
    try {
      if (sessionId?.startsWith("cs_")) {
        await fetch("/api/stripe/confirm-checkout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        }).catch(() => undefined);
      }
      onComplete?.();
    } finally {
      setCompleting(false);
    }
  };

  return (
    <div className="stripe-checkout-overlay" role="dialog" aria-modal="true" aria-label={title}>
      <button
        type="button"
        className="stripe-checkout-overlay-backdrop"
        aria-label="Close payment"
        onClick={onClose}
      />
      <div className="stripe-checkout-overlay-card">
        <div className="stripe-checkout-panel-head">
          <div>
            <p className="stripe-checkout-eyebrow">Remote Air Service</p>
            <h2 className="stripe-checkout-panel-title">{title}</h2>
          </div>
          <button
            type="button"
            className="stripe-checkout-panel-close"
            onClick={onClose}
            disabled={completing}
          >
            Close
          </button>
        </div>
        {completing ? (
          <p className="stripe-checkout-panel-lead" role="status">
            Confirming payment…
          </p>
        ) : null}
        <StripeEmbeddedCheckout
          clientSecret={clientSecret}
          publishableKey={publishableKey}
          onComplete={handleComplete}
        />
      </div>
    </div>
  );
}
