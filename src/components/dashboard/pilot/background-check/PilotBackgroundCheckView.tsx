"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { StripeCheckoutPanel } from "@/components/stripe/StripeEmbeddedCheckout";
import {
  BACKGROUND_CHECK_DEADLINE_DAYS,
  BACKGROUND_CHECK_FEE_USD,
} from "@/lib/background-check/rules";
import { useCheckoutReturnPoll } from "@/hooks/useCheckoutReturnPoll";
import { useEmbeddedCheckout } from "@/hooks/useEmbeddedCheckout";
import {
  BACKGROUND_CHECK_STATUS_LABELS,
  type BackgroundCheckStatus,
  type PilotBackgroundCheckDto,
} from "@/types/background-check";

function fmt(iso: string | null): string {
  return iso ? new Date(iso).toLocaleDateString() : "—";
}

type StepState = "done" | "current" | "todo";

function stepState(
  status: BackgroundCheckStatus,
  step: "pay" | "review" | "clear",
): StepState {
  const order = ["not_started", "paid", "in_review", "cleared", "not_cleared"] as const;
  const idx = order.indexOf(status);
  if (step === "pay") {
    if (idx <= 0) return "current";
    return "done";
  }
  if (step === "review") {
    if (status === "cleared" || status === "not_cleared") return "done";
    if (status === "paid" || status === "in_review") return "current";
    return "todo";
  }
  if (status === "cleared") return "done";
  if (status === "not_cleared") return "current";
  return "todo";
}

export function PilotBackgroundCheckView() {
  const [check, setCheck] = useState<PilotBackgroundCheckDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [consent, setConsent] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stripeReady, setStripeReady] = useState(true);
  const checkout = useEmbeddedCheckout();
  const [returnSessionId] = useState(() => {
    if (typeof window === "undefined") return null;
    return new URLSearchParams(window.location.search).get("session_id");
  });

  const load = useCallback(async () => {
    const res = await fetch("/api/pilot/background-check");
    const data = (await res.json()) as {
      check?: PilotBackgroundCheckDto;
      error?: string;
    };
    if (!res.ok || !data.check) {
      setError(data.error ?? "Could not load background check.");
      setLoading(false);
      return null;
    }
    setCheck(data.check);
    setLoading(false);
    return data.check;
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const confirmReturnSession = useCallback(async () => {
    if (!returnSessionId) return null;
    try {
      const res = await fetch("/api/pilot/background-check/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: returnSessionId }),
      });
      const data = (await res.json()) as {
        check?: PilotBackgroundCheckDto;
        error?: string;
      };
      if (res.ok && data.check) {
        setCheck(data.check);
        return data.check;
      }
    } catch {
      /* fall through to poll */
    }
    return null;
  }, [returnSessionId]);

  const { banner, bannerTone, polling } = useCheckoutReturnPoll({
    load: async () => {
      const confirmed = await confirmReturnSession();
      if (confirmed) return confirmed;
      return load();
    },
    isReady: (value) =>
      Boolean(
        value &&
          ["paid", "in_review", "cleared", "not_cleared"].includes(value.status),
      ),
    onUpdate: (value) => {
      if (value) setCheck(value);
    },
    attempts: 10,
    intervalMs: 1500,
  });

  async function pay() {
    setPaying(true);
    setError(null);
    const res = await fetch("/api/pilot/background-check/pay", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ consent }),
    });
    const data = (await res.json()) as {
      check?: PilotBackgroundCheckDto;
      clientSecret?: string;
      publishableKey?: string;
      error?: string;
    };
    if (res.ok && checkout.openFromResponse(data)) {
      setPaying(false);
      return;
    }
    if (!res.ok || !data.check) {
      setError(data.error ?? "Payment failed.");
      if (data.error?.toLowerCase().includes("stripe")) {
        setStripeReady(false);
      }
    } else {
      setCheck(data.check);
      setStripeReady(false);
    }
    setPaying(false);
  }

  const steps = useMemo(() => {
    if (!check) return [];
    return [
      {
        key: "pay" as const,
        title: "Pay fee",
        detail: `$${check.feeUsd} one-time via Stripe`,
        state: stepState(check.status, "pay"),
      },
      {
        key: "review" as const,
        title: "RAS review",
        detail: "Manual FAA / background review",
        state: stepState(check.status, "review"),
      },
      {
        key: "clear" as const,
        title: "Cleared",
        detail:
          check.status === "not_cleared"
            ? "Not cleared — contact support"
            : "Marketplace access unlocked",
        state: stepState(check.status, "clear"),
      },
    ];
  }, [check]);

  if (loading) return <p className="bgc-muted">Loading…</p>;

  return (
    <div className="bgc-root">
      <StripeCheckoutPanel
        clientSecret={checkout.clientSecret}
        publishableKey={checkout.publishableKey}
        sessionId={checkout.sessionId}
        title="Background check payment"
        onClose={checkout.close}
        onComplete={() => {
          checkout.close();
          void load();
        }}
      />
      {banner ? (
        <p
          className={
            bannerTone === "error" ? "bgc-banner bgc-banner--error" : "bgc-banner"
          }
          role="status"
        >
          {polling ? `${banner} Updating status…` : banner}
        </p>
      ) : null}

      <section className="bgc-card">
        <p className="bgc-eyebrow">Pilot compliance</p>
        <h1 className="bgc-title">
          Pilot <span>Background Check</span>
        </h1>
        <p className="bgc-text">
          One-time ${BACKGROUND_CHECK_FEE_USD} fee after membership is active and
          your profile is approved. Complete within {BACKGROUND_CHECK_DEADLINE_DAYS}{" "}
          days or proposals and hiring pause until cleared.
        </p>
      </section>

      {error ? <p className="bgc-error">{error}</p> : null}

      {check ? (
        <>
          <section className="bgc-card" aria-label="Progress">
            <div className="bgc-status-row">
              <p className="bgc-eyebrow">Status</p>
              <span className={`bgc-badge bgc-badge--${check.status}`}>
                {BACKGROUND_CHECK_STATUS_LABELS[check.status]}
              </span>
            </div>

            <ol className="bgc-steps">
              {steps.map((step) => (
                <li
                  key={step.key}
                  className={`bgc-step bgc-step--${step.state}`}
                >
                  <span className="bgc-step-mark" aria-hidden />
                  <div>
                    <p className="bgc-step-title">{step.title}</p>
                    <p className="bgc-step-detail">{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>

            {check.marketplacePaused ? (
              <div className="bgc-alert" role="alert">
                Marketplace access is paused until your background check is cleared.
              </div>
            ) : null}
          </section>

          <section className="bgc-card">
            <p className="bgc-eyebrow">Details</p>
            <dl className="bgc-grid">
              <div className="bgc-stat">
                <dt>Fee</dt>
                <dd>${check.feeUsd}</dd>
              </div>
              <div className="bgc-stat">
                <dt>Deadline</dt>
                <dd>{fmt(check.deadlineAt)}</dd>
              </div>
              <div className="bgc-stat">
                <dt>Days remaining</dt>
                <dd>
                  {check.status === "cleared" ? "—" : check.daysRemaining}
                </dd>
              </div>
              <div className="bgc-stat">
                <dt>Paid</dt>
                <dd>{fmt(check.paidAt)}</dd>
              </div>
              <div className="bgc-stat">
                <dt>FAA license</dt>
                <dd>
                  {check.faaVerifiedAt
                    ? `Verified ${fmt(check.faaVerifiedAt)}`
                    : "Pending"}
                </dd>
              </div>
            </dl>
          </section>

          {check.status === "not_started" ? (
            <section className="bgc-card bgc-pay-card">
              <p className="bgc-eyebrow">Payment</p>
              <h2 className="bgc-pay-title">Pay background check fee</h2>
              <label className="bgc-consent">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                />
                <span>
                  I consent to Remote Air Service conducting a background check,
                  including verification of my FAA license, and understand the $
                  {BACKGROUND_CHECK_FEE_USD} fee is non-refundable.
                </span>
              </label>
              {check.payBlockReason ? (
                <p className="bgc-error">{check.payBlockReason}</p>
              ) : null}
              <div className="bgc-pay-actions">
                <button
                  type="button"
                  className="bgc-btn"
                  disabled={!consent || !check.canPay || paying}
                  onClick={() => void pay()}
                >
                  {paying
                    ? "Loading payment…"
                    : `Pay $${check.feeUsd} with Stripe`}
                </button>
                <p className="bgc-muted">
                  {stripeReady
                    ? "Payment opens in this page — no redirect to Stripe. Status updates when you finish."
                    : "If Stripe is unavailable, a local demo mark may be used in development only."}
                </p>
              </div>
            </section>
          ) : null}

          {check.status === "paid" || check.status === "in_review" ? (
            <section className="bgc-card bgc-await-card">
              <p className="bgc-eyebrow">Next</p>
              <h2 className="bgc-pay-title">Payment received — awaiting review</h2>
              <p className="bgc-text">
                Your fee is recorded. Our team will verify your FAA credentials
                and clear the check. No further action is required from you right
                now.
              </p>
            </section>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
