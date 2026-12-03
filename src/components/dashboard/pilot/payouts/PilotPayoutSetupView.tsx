"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { PilotPayoutRequestPanel } from "@/components/dashboard/pilot/payouts/PilotPayoutRequestPanel";
import { StripeConnectOnboarding } from "@/components/stripe/StripeConnectOnboarding";

type PayoutStatus =
  | "not_started"
  | "pending"
  | "needs_info"
  | "complete"
  | "restricted";

const STATUS_META: Record<
  PayoutStatus,
  { label: string; description: string }
> = {
  not_started: {
    label: "Not started",
    description: "Select Stripe and complete setup in the panel below to receive job payouts.",
  },
  pending: {
    label: "Pending review",
    description: "Stripe is reviewing your details. Finish any remaining steps in the panel.",
  },
  complete: {
    label: "Complete",
    description: "Identity and bank details verified. You can receive job payouts.",
  },
  needs_info: {
    label: "Needs info",
    description: "Stripe needs more information. Continue in the panel below — no redirect.",
  },
  restricted: {
    label: "Restricted",
    description:
      "Stripe has limited this payout account. Continue setup below if they still need information, or disconnect and connect again.",
  },
};

export function PilotPayoutSetupView() {
  const [status, setStatus] = useState<PayoutStatus>("not_started");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [publishableKey, setPublishableKey] = useState<string | null>(null);
  const [provider, setProvider] = useState<"stripe" | null>(null);
  const [showEmbed, setShowEmbed] = useState(false);
  const [embedKey, setEmbedKey] = useState(0);
  const [busy, setBusy] = useState(false);

  const meta = STATUS_META[status];
  const connected = status !== "not_started";

  const load = useCallback(async () => {
    const res = await fetch("/api/pilot/payouts/connect");
    const data = (await res.json()) as {
      configured?: boolean;
      status?: PayoutStatus;
      publishableKey?: string | null;
      error?: string;
    };
    setConfigured(Boolean(data.configured));
    setPublishableKey(data.publishableKey ?? null);
    if (data.configured && data.status) {
      setStatus(data.status);
      if (data.status !== "not_started") setProvider("stripe");
      if (data.status === "needs_info" || data.status === "pending") {
        setShowEmbed(true);
      }
    }
    return data;
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const data = await load();
        if (cancelled) return;
        const params = new URLSearchParams(window.location.search);
        if (params.get("setup") === "1" && data.configured && data.publishableKey) {
          setProvider("stripe");
          setShowEmbed(true);
          const url = new URL(window.location.href);
          url.searchParams.delete("setup");
          window.history.replaceState({}, "", `${url.pathname}${url.search}`);
        }
      } catch {
        if (!cancelled) setConfigured(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [load]);

  async function handleExitEmbed() {
    setBusy(true);
    setNotice("Updating payout status…");
    setError(null);
    try {
      const data = await load();
      if (data.status === "complete") {
        setNotice("Payouts enabled. You’re ready to receive job earnings.");
        setShowEmbed(false);
      } else if (data.status === "needs_info" || data.status === "pending") {
        setNotice("Setup saved. Complete any remaining Stripe steps when ready.");
      } else {
        setNotice("Stripe setup closed. Select Stripe again to continue.");
      }
    } finally {
      setBusy(false);
    }
  }

  function startStripeSetup() {
    if (!configured || !publishableKey) {
      setError(
        "Stripe is not configured on this environment. Payouts require Stripe Connect.",
      );
      return;
    }
    setError(null);
    setProvider("stripe");
    setShowEmbed(true);
    setEmbedKey((k) => k + 1);
    setNotice(null);
  }

  async function handleRefresh() {
    setBusy(true);
    setError(null);
    try {
      const data = await load();
      if (data.status === "complete") {
        setNotice("Payout status is up to date — payouts enabled.");
        setShowEmbed(false);
      } else {
        setNotice(`Status: ${STATUS_META[data.status ?? "not_started"].label}.`);
      }
    } catch {
      setError("Could not refresh payout status.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDisconnect() {
    if (
      !window.confirm(
        "Disconnect Stripe from this RAS account? You can reconnect later. Held earnings stay held until a payout account is connected again.",
      )
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/pilot/payouts/connect", { method: "DELETE" });
      const data = (await res.json()) as { error?: string; status?: PayoutStatus };
      if (!res.ok) {
        setError(data.error ?? "Could not disconnect payout account.");
        return;
      }
      setStatus(data.status ?? "not_started");
      setProvider(null);
      setShowEmbed(false);
      setNotice("Stripe disconnected. Connect again when you are ready for payouts.");
    } catch {
      setError("Could not disconnect payout account.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="pilot-payouts-page">
      <header className="pilot-payouts-header">
        <div>
          <p className="pilot-payouts-eyebrow">BUSINESS / PAYOUTS</p>
          <h1 className="pilot-payouts-title">Payouts</h1>
          <p className="pilot-payouts-subtitle">
            Connect Stripe, then request release of held earnings. Admins select which
            requested amounts to run (platform keeps 15% commission).
          </p>
        </div>
        <Link href="/dashboard/pilot/payments" className="ras-btn-outline">
          ← Earnings
        </Link>
      </header>

      {notice ? (
        <p className="pilot-payouts-banner" role="status">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p className="pilot-payouts-banner pilot-payouts-banner--error" role="alert">
          {error}
        </p>
      ) : null}

      <section className="pilot-payouts-panel" aria-label="Payout provider">
        <div className="pilot-payouts-status-row">
          <div>
            <h2 className="pilot-payouts-panel-title">Payout provider</h2>
            <p className="pilot-payouts-text">
              Connect Stripe to verify bank and identity details inside this dashboard.
            </p>
          </div>
          <span className={`pilot-payouts-badge pilot-payouts-badge--${status}`}>
            {meta.label}
          </span>
        </div>

        <div className="pilot-payouts-provider-grid" role="radiogroup" aria-label="Provider">
          <button
            type="button"
            role="radio"
            aria-checked={provider === "stripe"}
            className={`pilot-payouts-provider${provider === "stripe" ? " pilot-payouts-provider--selected" : ""}`}
            onClick={() => {
              setProvider("stripe");
              if (status !== "complete") startStripeSetup();
            }}
            disabled={configured === false || busy}
          >
            <span className="pilot-payouts-provider-name">Stripe</span>
            <span className="pilot-payouts-provider-blurb">
              Required for RAS job payouts. Secure bank + identity collection in this page.
            </span>
          </button>
        </div>

        <p className="pilot-payouts-text pilot-payouts-text--tight">{meta.description}</p>

        <div className="pilot-payouts-actions">
          {status === "complete" ? (
            <>
              <span className="pilot-payouts-ready-pill" role="status">
                Payouts ready
              </span>
              <button
                type="button"
                className="ras-btn-outline"
                onClick={() => void handleRefresh()}
                disabled={busy || configured === false}
              >
                Refresh status
              </button>
              <button
                type="button"
                className="ras-btn-outline"
                onClick={startStripeSetup}
                disabled={busy || configured === false}
              >
                Update details
              </button>
              <button
                type="button"
                className="ras-btn-danger"
                onClick={() => void handleDisconnect()}
                disabled={busy}
              >
                Disconnect Stripe
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="ras-btn-primary"
                onClick={startStripeSetup}
                disabled={configured === false || busy}
              >
                {showEmbed ? "Reload Stripe setup" : "Set up with Stripe"}
              </button>
              {connected ? (
                <>
                  <button
                    type="button"
                    className="ras-btn-outline"
                    onClick={() => void handleRefresh()}
                    disabled={busy || configured === false}
                  >
                    Refresh status
                  </button>
                  <button
                    type="button"
                    className="ras-btn-danger"
                    onClick={() => void handleDisconnect()}
                    disabled={busy}
                  >
                    Disconnect Stripe
                  </button>
                </>
              ) : null}
            </>
          )}
        </div>

        {configured === false ? (
          <p className="pilot-payouts-hint">
            Stripe keys are missing in this environment, so payout onboarding cannot
            start.
          </p>
        ) : null}
      </section>

      {showEmbed && publishableKey ? (
        <section
          className="pilot-payouts-panel pilot-payouts-embed-panel"
          aria-label="Stripe Connect setup"
        >
          <h2 className="pilot-payouts-panel-title">Stripe Connect</h2>
          <p className="pilot-payouts-text">
            Complete the steps below. Your bank details stay with Stripe — RAS never
            stores them.
          </p>
          <StripeConnectOnboarding
            key={embedKey}
            publishableKey={publishableKey}
            onExit={() => void handleExitEmbed()}
          />
        </section>
      ) : null}

      <PilotPayoutRequestPanel />

      {status === "complete" && !showEmbed ? (
        <section className="pilot-payouts-panel" aria-label="Tax and identity">
          <h2 className="pilot-payouts-panel-title">Tax &amp; identity</h2>
          <p className="pilot-payouts-text">
            Collected securely by Stripe during Connect setup. Not stored on Remote Air
            Service.
          </p>
          <p className="pilot-payouts-hint">Collection: Completed via Stripe</p>
        </section>
      ) : null}
    </div>
  );
}
