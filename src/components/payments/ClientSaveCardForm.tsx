"use client";

import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe, type Stripe } from "@stripe/stripe-js";
import { useEffect, useMemo, useState } from "react";

const METHODS_API = "/api/client/billing/payment-methods";

let stripePromise: Promise<Stripe | null> | null = null;
let stripePromiseKey: string | null = null;

function getStripePromise(publishableKey: string) {
  if (!stripePromise || stripePromiseKey !== publishableKey) {
    stripePromiseKey = publishableKey;
    stripePromise = loadStripe(publishableKey);
  }
  return stripePromise;
}

type ClientSaveCardFormProps = {
  onSaved: () => void;
  onCancel: () => void;
};

export function ClientSaveCardForm({ onSaved, onCancel }: ClientSaveCardFormProps) {
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [publishableKey, setPublishableKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(METHODS_API, { method: "POST" });
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok || !data.clientSecret || !data.publishableKey) {
          setError(data.error ?? "Could not open the card form.");
          return;
        }
        setClientSecret(data.clientSecret);
        setPublishableKey(data.publishableKey);
      } catch {
        if (!cancelled) setError("Could not open the card form.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const stripe = useMemo(
    () => (publishableKey ? getStripePromise(publishableKey) : null),
    [publishableKey],
  );

  if (error) {
    return (
      <div className="space-y-3">
        <p className="text-sm text-red-400" role="alert">
          {error}
        </p>
        <button type="button" className="ras-btn-outline" onClick={onCancel}>
          Close
        </button>
      </div>
    );
  }

  if (!clientSecret || !stripe) {
    return <p className="ras-help">Loading secure card form…</p>;
  }

  return (
    <Elements
      stripe={stripe}
      options={{
        clientSecret,
        appearance: {
          theme: "night",
          variables: {
            colorPrimary: "#d8b339",
            colorBackground: "#181613",
            colorText: "#f4f1ea",
            borderRadius: "6px",
          },
        },
      }}
    >
      <SaveCardFields onSaved={onSaved} onCancel={onCancel} />
    </Elements>
  );
}

function SaveCardFields({ onSaved, onCancel }: ClientSaveCardFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!stripe || !elements) return;
    setSaving(true);
    setError(null);
    const result = await stripe.confirmSetup({
      elements,
      redirect: "if_required",
      confirmParams: { return_url: window.location.href },
    });
    if (result.error) {
      setError(result.error.message ?? "Could not save the card.");
      setSaving(false);
      return;
    }
    onSaved();
  }

  return (
    <form onSubmit={(event) => void save(event)} className="space-y-3">
      <PaymentElement
        options={{
          layout: "tabs",
          wallets: { applePay: "never", googlePay: "never", link: "never" },
        }}
      />
      {error ? (
        <p className="text-sm text-red-400" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="ras-btn-primary" disabled={!stripe || saving}>
          {saving ? "Saving…" : "Save card"}
        </button>
        <button type="button" className="ras-btn-outline" disabled={saving} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
