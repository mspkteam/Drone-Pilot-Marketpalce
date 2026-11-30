"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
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
    description: "Payouts are paused until the issue on your payout account is resolved.",
  },
};

const PROVIDERS = [
  {
    id: "stripe" as const,
    name: "Stripe",
    blurb: "Required for RAS job payouts. Secure bank + identity collection in this page.",
  },
];

export function PilotPayoutSetupView() {
  const [status, setStatus] = useState<PayoutStatus>("not_started");
  const [notice, setNotice] = useState<string | null>(null);
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [publishableKey, setPublishableKey] = useState<string | null>(null);
  const [provider, setProvider] = useState<"stripe" | null>(null);
  const [showEmbed, setShowEmbed] = useState(false);
  const [embedKey, setEmbedKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const meta = STATUS_META[status];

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
    setRefreshing(true);
    setNotice("Updating payout status…");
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
      setRefreshing(false);
    }
  }

  function startStripeSetup() {
    if (!configured || !publishableKey) {
      setNotice(
        "Stripe is not configured on this environment. Payouts require Stripe Connect.",
      );
      return;
    }
    setProvider("stripe");
    setShowEmbed(true);
    setEmbedKey((k) => k + 1);
    setNotice(null);
  }

  return (
    <div className="pilot-payouts-page">
      <header className="pilot-payouts-header">
        <div>
          <p className="pilot-payouts-eyebrow">BUSINESS / PAYOUTS</p>
          <h1 className="pilot-payouts-title">Payout setup</h1>
          <p className="pilot-payouts-subtitle">
            Job earnings pay out through <strong>Stripe</strong> only (platform keeps
            15% commission). Setup stays on this page — no redirect to Stripe.
          </p>
        </div>
        <Link href="/dashboard/pilot/payments" className="pilot-payouts-btn-outline">
          ← Earnings
        </Link>
      </header>

      {notice ? (
        <p className="pilot-payouts-banner" role="status">
          {refreshing ? `${notice}` : notice}
        </p>
      ) : null}

      <section className="pilot-payouts-panel" aria-label="Payout provider">
        <div className="pilot-payouts-status-row">
          <div>
            <h2 className="pilot-payouts-panel-title">Payout provider</h2>
            <p className="pilot-payouts-text">
              Choose Stripe to connect bank and identity details inside this dashboard.
            </p>
          </div>
          <span className={`pilot-payouts-badge pilot-payouts-badge--${status}`}>
            {meta.label}
          </span>
        </div>

        <div className="pilot-payouts-provider-grid" role="radiogroup" aria-label="Provider">
          {PROVIDERS.map((p) => {
            const selected = provider === p.id;
            return (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={selected}
                className={`pilot-payouts-provider${selected ? " pilot-payouts-provider--selected" : ""}`}
                onClick={() => {
                  setProvider(p.id);
                  if (status !== "complete") startStripeSetup();
                }}
                disabled={configured === false}
              >
                <span className="pilot-payouts-provider-name">{p.name}</span>
                <span className="pilot-payouts-provider-blurb">{p.blurb}</span>
              </button>
            );
          })}
        </div>

        <p className="pilot-payouts-text" style={{ marginTop: "1rem" }}>
          {meta.description}
        </p>

        <div className="pilot-payouts-actions">
          {status !== "complete" ? (
            <button
              type="button"
              className="pilot-payouts-btn-gold"
              onClick={startStripeSetup}
              disabled={configured === false || refreshing}
            >
              {showEmbed ? "Reload Stripe setup" : "Set up with Stripe"}
            </button>
          ) : (
            <button type="button" className="pilot-payouts-btn-gold" disabled>
              Payouts ready
            </button>
          )}
          <button
            type="button"
            className="pilot-payouts-btn-outline"
            onClick={() => void load()}
            disabled={refreshing || configured === false}
          >
            Refresh status
          </button>
        </div>

        {configured === false ? (
          <p className="pilot-payouts-hint">
            Stripe keys are missing in this environment, so payout onboarding cannot
            start.
          </p>
        ) : null}
      </section>

      {showEmbed && publishableKey && status !== "complete" ? (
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

      {status === "complete" ? (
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
