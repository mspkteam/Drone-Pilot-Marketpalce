"use client";

import {
  EmbeddedCheckout,
  EmbeddedCheckoutProvider,
} from "@stripe/react-stripe-js";
import { loadStripe, type Stripe } from "@stripe/stripe-js";
import { useMemo } from "react";
import "@/styles/stripe-embedded.css";

let stripePromise: Promise<Stripe | null> | null = null;

function getStripePromise(publishableKey: string) {
  if (!stripePromise) {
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
 * In-page Stripe Embedded Checkout (no redirect to hosted checkout.stripe.com).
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

  return (
    <div className={className ?? "stripe-embedded-checkout"}>
      <EmbeddedCheckoutProvider
        stripe={stripe}
        options={{
          clientSecret,
          onComplete,
        }}
      >
        <EmbeddedCheckout />
      </EmbeddedCheckoutProvider>
    </div>
  );
}

type StripeCheckoutPanelProps = {
  clientSecret: string | null;
  publishableKey: string | null;
  title?: string;
  onClose: () => void;
  onComplete?: () => void;
};

/** Dashboard panel that hosts embedded Checkout until the user closes it. */
export function StripeCheckoutPanel({
  clientSecret,
  publishableKey,
  title = "Secure payment",
  onClose,
  onComplete,
}: StripeCheckoutPanelProps) {
  if (!clientSecret || !publishableKey) return null;

  return (
    <section className="stripe-checkout-panel" aria-label={title}>
      <div className="stripe-checkout-panel-head">
        <h2 className="stripe-checkout-panel-title">{title}</h2>
        <button
          type="button"
          className="stripe-checkout-panel-close"
          onClick={onClose}
        >
          Close
        </button>
      </div>
      <p className="stripe-checkout-panel-lead">
        Pay here without leaving Remote Air Service. Card details go to Stripe
        only.
      </p>
      <StripeEmbeddedCheckout
        clientSecret={clientSecret}
        publishableKey={publishableKey}
        onComplete={onComplete}
      />
    </section>
  );
}
