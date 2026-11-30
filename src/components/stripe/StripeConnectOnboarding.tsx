"use client";

import {
  ConnectAccountOnboarding,
  ConnectComponentsProvider,
} from "@stripe/react-connect-js";
import {
  loadConnectAndInitialize,
  type StripeConnectInstance,
} from "@stripe/connect-js";
import { useEffect, useMemo, useState } from "react";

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
  const [ready, setReady] = useState(false);

  const connectInstance = useMemo(() => {
    if (!publishableKey) return null;
    try {
      return loadConnectAndInitialize({
        publishableKey,
        fetchClientSecret: async () => {
          const res = await fetch("/api/pilot/payouts/connect", { method: "POST" });
          const data = (await res.json()) as {
            clientSecret?: string;
            error?: string;
          };
          if (!res.ok || !data.clientSecret) {
            setError(data.error ?? "Could not start Stripe setup.");
            throw new Error(data.error ?? "Account session failed");
          }
          setError(null);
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
    } catch (err) {
      console.error("[StripeConnectOnboarding]", err);
      setError("Could not initialize Stripe Connect.");
      return null;
    }
  }, [publishableKey]);

  useEffect(() => {
    if (!connectInstance) return;
    setReady(true);
  }, [connectInstance]);

  if (error && !connectInstance) {
    return (
      <p className="pilot-payouts-banner" role="alert">
        {error}
      </p>
    );
  }

  if (!connectInstance || !ready) {
    return <p className="pilot-payouts-hint">Loading Stripe setup…</p>;
  }

  return (
    <div className={className ?? "stripe-connect-embed"}>
      {error ? (
        <p className="pilot-payouts-banner" role="alert">
          {error}
        </p>
      ) : null}
      <ConnectComponentsProvider connectInstance={connectInstance as StripeConnectInstance}>
        <ConnectAccountOnboarding
          onExit={() => {
            onExit();
          }}
        />
      </ConnectComponentsProvider>
    </div>
  );
}
