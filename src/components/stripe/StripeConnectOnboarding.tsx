"use client";

import {
  ConnectAccountOnboarding,
  ConnectComponentsProvider,
} from "@stripe/react-connect-js";
import {
  loadConnectAndInitialize,
  type StripeConnectInstance,
} from "@stripe/connect-js";
import { useEffect, useState } from "react";

type StripeConnectOnboardingProps = {
  publishableKey: string;
  /** Called when the pilot exits the embedded flow (done or closed). */
  onExit: () => void;
  className?: string;
};

/**
 * In-app Stripe Connect Account Onboarding (no redirect to Stripe-hosted pages).
 * Fetches a fresh Account Session client_secret from /api/pilot/payouts/connect.
 */
export function StripeConnectOnboarding({
  publishableKey,
  onExit,
  className,
}: StripeConnectOnboardingProps) {
  const [error, setError] = useState<string | null>(null);
  const [connectInstance, setConnectInstance] =
    useState<StripeConnectInstance | null>(null);

  useEffect(() => {
    if (!publishableKey) {
      setConnectInstance(null);
      return;
    }

    let cancelled = false;
    setError(null);

    try {
      const instance = loadConnectAndInitialize({
        publishableKey,
        fetchClientSecret: async () => {
          const res = await fetch("/api/pilot/payouts/connect", {
            method: "POST",
          });
          const data = (await res.json()) as {
            clientSecret?: string;
            error?: string;
          };
          if (!res.ok || !data.clientSecret) {
            const message = data.error ?? "Could not start Stripe setup.";
            if (!cancelled) setError(message);
            throw new Error(message);
          }
          if (!cancelled) setError(null);
          return data.clientSecret;
        },
        appearance: {
          overlays: "dialog",
          variables: {
            colorPrimary: "#d8b339",
            colorBackground: "#181613",
            colorText: "#f4f1ea",
            colorDanger: "#ec7a6f",
            borderRadius: "6px",
            fontFamily: "inherit",
          },
        },
      });
      if (!cancelled) setConnectInstance(instance);
    } catch (err) {
      console.error("[StripeConnectOnboarding]", err);
      if (!cancelled) {
        setError("Could not initialize Stripe Connect.");
        setConnectInstance(null);
      }
    }

    return () => {
      cancelled = true;
    };
  }, [publishableKey]);

  if (error && !connectInstance) {
    return (
      <p className="pilot-payouts-banner" role="alert">
        {error}
      </p>
    );
  }

  if (!connectInstance) {
    return <p className="pilot-payouts-hint">Loading Stripe setup…</p>;
  }

  return (
    <div className={className ?? "stripe-connect-embed"}>
      {error ? (
        <p className="pilot-payouts-banner" role="alert">
          {error}
        </p>
      ) : null}
      <ConnectComponentsProvider connectInstance={connectInstance}>
        <ConnectAccountOnboarding
          onExit={() => {
            onExit();
          }}
        />
      </ConnectComponentsProvider>
    </div>
  );
}
