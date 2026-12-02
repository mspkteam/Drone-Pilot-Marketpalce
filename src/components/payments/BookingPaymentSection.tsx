"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { BookingChangeOrders } from "@/components/payments/BookingChangeOrders";
import {
  EstimatedPaymentBreakdown,
  PaymentBreakdown,
} from "@/components/payments/PaymentBreakdown";
import {
  PaymentStepUpDialog,
  type PaymentStepUpPayload,
} from "@/components/payments/PaymentStepUpDialog";
import { StripeCheckoutPanel } from "@/components/stripe/StripeEmbeddedCheckout";
import { useCheckoutReturnPoll } from "@/hooks/useCheckoutReturnPoll";
import { useEmbeddedCheckout } from "@/hooks/useEmbeddedCheckout";
import { paymentStatusLabel } from "@/lib/payments/checkout-return";
import type { ChangeOrderSummaryDto } from "@/types/change-order";
import type { PaymentDto } from "@/types/payment";

type BookingPaymentSectionProps = {
  bookingId: string;
  bookingStatus: string;
  actor: "client" | "pilot";
};

type LoadResult = {
  payment: PaymentDto | null;
  summary: ChangeOrderSummaryDto | null;
};

export function BookingPaymentSection({
  bookingId,
  bookingStatus,
  actor,
}: BookingPaymentSectionProps) {
  const [payment, setPayment] = useState<PaymentDto | null>(null);
  const [summary, setSummary] = useState<ChangeOrderSummaryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [stepUpOpen, setStepUpOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const checkout = useEmbeddedCheckout();

  const apiBase =
    actor === "client" ? "/api/client/bookings" : "/api/pilot/bookings";
  const cancelled = bookingStatus === "cancelled";

  const load = useCallback(async (): Promise<LoadResult> => {
    const [paymentData, summaryData] = await Promise.all([
      fetch(`${apiBase}/${bookingId}/payment`).then((r) => r.json()),
      fetch(`${apiBase}/${bookingId}/change-orders`).then((r) => r.json()),
    ]);
    const nextPayment = (paymentData.payment as PaymentDto | null) ?? null;
    const nextSummary =
      (summaryData.summary as ChangeOrderSummaryDto | null) ?? null;
    setPayment(nextPayment);
    setSummary(nextSummary);
    return { payment: nextPayment, summary: nextSummary };
  }, [apiBase, bookingId]);

  useEffect(() => {
    load()
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [load]);

  const { banner, bannerTone, polling } = useCheckoutReturnPoll({
    load,
    isReady: (value, state) => {
      if (state.kind === "change_order") {
        return Boolean(
          value.summary?.changeOrders.some((c) => c.status === "charged"),
        );
      }
      if (state.kind === "payment") {
        return Boolean(
          value.payment &&
            ["held", "held_dispute", "succeeded"].includes(value.payment.status),
        );
      }
      return Boolean(
        value.payment &&
          !["pending", "failed"].includes(value.payment.status),
      );
    },
    onUpdate: (value) => {
      setPayment(value.payment);
      setSummary(value.summary);
    },
  });

  async function payNowWithStepUp(payload: PaymentStepUpPayload) {
    if (actor !== "client") return;
    setPaying(true);
    setActionError(null);
    try {
      const res = await fetch(`${apiBase}/${bookingId}/payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !checkout.openFromResponse(data)) {
        setActionError(data.error ?? "Could not start payment.");
        return;
      }
      setStepUpOpen(false);
    } catch {
      setActionError("Could not start payment.");
    } finally {
      setPaying(false);
    }
  }

  if (cancelled) return null;
  if (loading) {
    return <p className="ras-help">Loading payment details…</p>;
  }

  const canPay =
    actor === "client" &&
    payment?.provider === "stripe" &&
    (payment.status === "pending" || payment.status === "failed");

  return (
    <div className="space-y-4">
      <PaymentStepUpDialog
        open={stepUpOpen}
        busy={paying}
        onClose={() => setStepUpOpen(false)}
        onConfirm={(payload) => void payNowWithStepUp(payload)}
      />
      <StripeCheckoutPanel
        clientSecret={checkout.clientSecret}
        publishableKey={checkout.publishableKey}
        sessionId={checkout.sessionId}
        title="Escrow payment"
        onClose={checkout.close}
        onComplete={() => {
          checkout.close();
          void load();
        }}
      />
      {banner ? (
        <p
          className={
            bannerTone === "error"
              ? "rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
              : "rounded-lg border border-gold/30 bg-gold/10 px-4 py-3 text-sm text-gold-dark"
          }
          role="status"
        >
          {polling ? `${banner} (updating…)` : banner}
        </p>
      ) : null}
      {actionError ? (
        <p className="text-sm text-red-400" role="alert">
          {actionError}
        </p>
      ) : null}

      {payment ? (
        <>
          <PaymentBreakdown payment={payment} viewerRole={actor} />
          <p className="ras-help">
            Live status: <strong>{paymentStatusLabel(payment.status)}</strong>
            {payment.provider === "stripe" ? " · Stripe" : " · Ledger"}
          </p>
          {canPay ? (
            <button
              type="button"
              className="ras-btn"
              disabled={paying}
              onClick={() => {
                setActionError(null);
                setStepUpOpen(true);
              }}
            >
              {paying ? "Loading payment…" : "Pay now (job + 6% fee)"}
            </button>
          ) : null}
          {actor === "pilot" ? (
            <PilotPaymentNextSteps
              bookingStatus={bookingStatus}
              paymentStatus={payment.status}
            />
          ) : null}
        </>
      ) : summary ? (
        <EstimatedPaymentBreakdown
          jobAmount={summary.currentAmount}
          currency={summary.currency}
          commissionRate={summary.commissionRate}
          viewerRole={actor}
        />
      ) : (
        <p className="ras-panel ras-muted text-sm">
          Payment record appears when the booking is funded or completed.
        </p>
      )}

      {summary && bookingStatus !== "completed" ? (
        <BookingChangeOrders
          bookingId={bookingId}
          bookingStatus={bookingStatus}
          actor={actor}
          summary={summary}
          onChanged={() => void load()}
        />
      ) : null}
    </div>
  );
}

function PilotPaymentNextSteps({
  bookingStatus,
  paymentStatus,
}: {
  bookingStatus: string;
  paymentStatus: string;
}) {
  if (paymentStatus === "succeeded") {
    return (
      <p className="rounded-lg border border-gold/30 bg-gold/10 px-4 py-3 text-sm text-gold-dark">
        Payout released to your Stripe account (job amount minus platform
        commission). Track it under{" "}
        <Link href="/dashboard/pilot/payments" className="underline">
          Earnings
        </Link>
        . You can also request held amounts under Payouts so an admin can select them for release.
      </p>
    );
  }

  if (paymentStatus === "held" || paymentStatus === "held_dispute") {
    const disputed = paymentStatus === "held_dispute";
    return (
      <div className="rounded-lg border border-gold/30 bg-gold/10 px-4 py-3 text-sm text-gold-dark space-y-2">
        <p>
          {disputed
            ? "Funds are paused while a dispute is open. Payout resumes after resolution."
            : bookingStatus === "completed"
              ? "Job is complete and funds are held. If your payout account is ready, money transfers automatically — or an admin can run pending payouts. If Connect is incomplete, finish setup first."
              : "Client payment is in escrow. You are paid after the client approves delivery (or after the 14-day auto-release)."}
        </p>
        {!disputed ? (
          <p>
            <Link href="/dashboard/pilot/payouts" className="underline font-semibold">
              Open payout setup
            </Link>
            {" · "}
            <Link href="/dashboard/pilot/payments" className="underline">
              View earnings
            </Link>
          </p>
        ) : null}
      </div>
    );
  }

  if (paymentStatus === "pending" || paymentStatus === "failed") {
    return (
      <p className="ras-help">
        Waiting for the client to fund escrow before work payouts can start.
      </p>
    );
  }

  return null;
}
