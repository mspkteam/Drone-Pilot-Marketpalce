"use client";

import { loadStripe } from "@stripe/stripe-js";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
import { ClientSaveCardForm } from "@/components/payments/ClientSaveCardForm";
import { StripeCheckoutPanel } from "@/components/stripe/StripeEmbeddedCheckout";
import { useCheckoutReturnPoll } from "@/hooks/useCheckoutReturnPoll";
import { useEmbeddedCheckout } from "@/hooks/useEmbeddedCheckout";
import { paymentStatusLabel } from "@/lib/payments/checkout-return";
import { isPaidEscrowStatus } from "@/lib/payments/escrow-status";
import type { ChangeOrderSummaryDto } from "@/types/change-order";
import type { PaymentDto } from "@/types/payment";

const METHODS_API = "/api/client/billing/payment-methods" as const;

type SavedCard = {
  id: string;
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
};

type BookingPaymentSectionProps = {
  bookingId: string;
  bookingStatus: string;
  actor: "client" | "pilot";
};

type LoadResult = {
  payment: PaymentDto | null;
  summary: ChangeOrderSummaryDto | null;
  cards: SavedCard[];
};

type PendingPayAction =
  | { kind: "checkout" }
  | { kind: "saved_card"; paymentMethodId: string }
  | { kind: "finalize"; paymentIntentId: string };

export function BookingPaymentSection({
  bookingId,
  bookingStatus,
  actor,
}: BookingPaymentSectionProps) {
  const router = useRouter();
  const [payment, setPayment] = useState<PaymentDto | null>(null);
  const [summary, setSummary] = useState<ChangeOrderSummaryDto | null>(null);
  const [cards, setCards] = useState<SavedCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [stepUpOpen, setStepUpOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingPayAction | null>(
    null,
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const [addingCard, setAddingCard] = useState(false);
  const checkout = useEmbeddedCheckout();

  const apiBase =
    actor === "client" ? "/api/client/bookings" : "/api/pilot/bookings";
  const cancelled = bookingStatus === "cancelled";

  const loadCards = useCallback(async (): Promise<SavedCard[]> => {
    if (actor !== "client") return [];
    try {
      const res = await fetch(METHODS_API);
      const data = await res.json();
      const next = (data.methods as SavedCard[] | undefined) ?? [];
      setCards(next);
      return next;
    } catch {
      setCards([]);
      return [];
    }
  }, [actor]);

  const load = useCallback(async (): Promise<LoadResult> => {
    const [paymentData, summaryData, nextCards] = await Promise.all([
      fetch(`${apiBase}/${bookingId}/payment`).then((r) => r.json()),
      fetch(`${apiBase}/${bookingId}/change-orders`).then((r) => r.json()),
      loadCards(),
    ]);
    const nextPayment = (paymentData.payment as PaymentDto | null) ?? null;
    const nextSummary =
      (summaryData.summary as ChangeOrderSummaryDto | null) ?? null;
    setPayment(nextPayment);
    setSummary(nextSummary);
    return { payment: nextPayment, summary: nextSummary, cards: nextCards };
  }, [apiBase, bookingId, loadCards]);

  useEffect(() => {
    load()
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, [load]);

  const { banner, bannerTone, polling } = useCheckoutReturnPoll({
    load,
    isReady: (value, state) => {
      if (state.kind === "setup") return value.cards.length > 0;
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
          !["pending", "failed", "processing"].includes(value.payment.status),
      );
    },
    onUpdate: (value) => {
      setPayment(value.payment);
      setSummary(value.summary);
      setCards(value.cards);
      if (value.payment && isPaidEscrowStatus(value.payment.status)) {
        router.refresh();
      }
    },
  });

  function openStepUp(action: PendingPayAction) {
    setActionError(null);
    setPendingAction(action);
    setStepUpOpen(true);
  }

  async function confirmRequiresAction(
    clientSecret: string,
    publishableKey: string,
    paymentIntentId: string,
    stepUp: PaymentStepUpPayload,
  ) {
    const stripe = await loadStripe(publishableKey);
    if (!stripe) {
      setActionError("Could not load Stripe to confirm the payment.");
      return;
    }
    const result = await stripe.confirmCardPayment(clientSecret, {
      // Needed if Stripe uses a redirect-based 3DS challenge.
      return_url: window.location.href,
    });
    if (result.error) {
      setActionError(result.error.message ?? "Card authentication failed.");
      return;
    }
    const res = await fetch(`${apiBase}/${bookingId}/payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...stepUp, paymentIntentId }),
    });
    const data = await res.json();
    if (!res.ok || !data.paid) {
      setActionError(data.error ?? "Could not confirm payment.");
      return;
    }
    setStepUpOpen(false);
    setPendingAction(null);
    await load();
    router.refresh();
  }

  async function payNowWithStepUp(payload: PaymentStepUpPayload) {
    if (actor !== "client" || !pendingAction) return;
    setPaying(true);
    setActionError(null);
    try {
      if (pendingAction.kind === "checkout") {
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
        setPendingAction(null);
        return;
      }

      if (pendingAction.kind === "finalize") {
        const res = await fetch(`${apiBase}/${bookingId}/payment`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...payload,
            paymentIntentId: pendingAction.paymentIntentId,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.paid) {
          setActionError(data.error ?? "Could not confirm payment.");
          return;
        }
        setStepUpOpen(false);
        setPendingAction(null);
        await load();
        router.refresh();
        return;
      }

      const res = await fetch(`${apiBase}/${bookingId}/payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          paymentMethodId: pendingAction.paymentMethodId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setActionError(data.error ?? "Could not charge saved card.");
        return;
      }
      if (data.requiresAction && data.clientSecret && data.publishableKey) {
        await confirmRequiresAction(
          data.clientSecret,
          data.publishableKey,
          data.paymentIntentId,
          payload,
        );
        return;
      }
      if (!data.paid) {
        setActionError(data.error ?? "Could not charge saved card.");
        return;
      }
      setStepUpOpen(false);
      setPendingAction(null);
      await load();
      router.refresh();
    } catch {
      setActionError("Could not complete payment.");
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
        onClose={() => {
          setStepUpOpen(false);
          setPendingAction(null);
        }}
        onConfirm={(payload) => void payNowWithStepUp(payload)}
      />
      <StripeCheckoutPanel
        clientSecret={checkout.clientSecret}
        publishableKey={checkout.publishableKey}
        sessionId={checkout.sessionId}
        title={checkout.clientSecret ? "Secure payment" : "Escrow payment"}
        onClose={checkout.close}
        onComplete={() => {
          void load().then(() => router.refresh());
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
            <div className="space-y-3">
              {cards.length > 0 ? (
                <ul className="space-y-2">
                  {cards.map((card) => (
                    <li
                      key={card.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--dash-border,rgba(216,179,57,0.28))] px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-[var(--color-text,#f4f1ea)]">
                          {card.brand.toUpperCase()} •••• {card.last4}
                        </p>
                        <p className="ras-help">
                          Expires {String(card.expMonth).padStart(2, "0")}/{card.expYear}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="ras-btn-primary"
                        disabled={paying}
                        onClick={() =>
                          openStepUp({
                            kind: "saved_card",
                            paymentMethodId: card.id,
                          })
                        }
                      >
                        {paying &&
                        pendingAction?.kind === "saved_card" &&
                        pendingAction.paymentMethodId === card.id
                          ? "Charging…"
                          : "Pay with this card"}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="ras-help">No saved card yet. Add a payment method, or pay now.</p>
              )}
              {addingCard ? (
                <ClientSaveCardForm
                  onSaved={() => {
                    setAddingCard(false);
                    void load();
                  }}
                  onCancel={() => setAddingCard(false)}
                />
              ) : (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={cards.length > 0 ? "ras-btn-outline" : "ras-btn-primary"}
                    disabled={paying}
                    onClick={() => openStepUp({ kind: "checkout" })}
                  >
                    {paying && pendingAction?.kind === "checkout"
                      ? "Loading payment…"
                      : cards.length > 0
                        ? "Pay with a different card"
                        : "Pay now (job + 6% fee)"}
                  </button>
                  <button
                    type="button"
                    className="ras-btn-outline"
                    disabled={paying}
                    onClick={() => setAddingCard(true)}
                  >
                    {cards.length > 0 ? "Add another payment method" : "Add payment method"}
                  </button>
                </div>
              )}
            </div>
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
        .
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
              ? "Job is complete and funds are held in escrow. Open Payouts to request release — an admin then runs selected payouts to your Stripe account."
              : "Client payment is in escrow. After delivery is approved, request payout under Payouts."}
        </p>
        {!disputed ? (
          <p>
            <Link href="/dashboard/pilot/payouts" className="underline font-semibold">
              {bookingStatus === "completed" ? "Request payout" : "Open payout setup"}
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
