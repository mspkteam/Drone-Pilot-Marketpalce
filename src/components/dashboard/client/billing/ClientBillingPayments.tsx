"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  PaymentStepUpDialog,
  type PaymentStepUpPayload,
} from "@/components/payments/PaymentStepUpDialog";
import { ClientSaveCardForm } from "@/components/payments/ClientSaveCardForm";
import { StripeCheckoutPanel } from "@/components/stripe/StripeEmbeddedCheckout";
import {
  formatInvoiceAmount,
  formatInvoiceDate,
  type ClientBillingInvoice,
} from "@/lib/client/billing-format";
import { useCheckoutReturnPoll } from "@/hooks/useCheckoutReturnPoll";
import { useEmbeddedCheckout } from "@/hooks/useEmbeddedCheckout";
import { paymentStatusLabel } from "@/lib/payments/checkout-return";
import type { PaymentListItemDto } from "@/types/payment";
import { DownloadIcon } from "./ClientBillingIcons";

const PAYMENTS_API = "/api/client/payments" as const;
const METHODS_API = "/api/client/billing/payment-methods" as const;

type SavedCard = {
  id: string;
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
};

function mapPaymentToInvoice(
  payment: PaymentListItemDto,
): ClientBillingInvoice {
  return {
    id: payment.id,
    invoiceId: payment.invoiceLabel,
    projectLabel: payment.booking.job.title,
    dateLabel: formatInvoiceDate(payment.createdAt),
    amount: formatInvoiceAmount(payment.amountGross + (payment.serviceFeeAmount ?? 0), payment.currency),
    paymentId: payment.id,
  };
}

export function ClientBillingPayments() {
  const [payments, setPayments] = useState<PaymentListItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stripeReady, setStripeReady] = useState<boolean | null>(null);
  const [methodsError, setMethodsError] = useState<string | null>(null);
  const [cards, setCards] = useState<SavedCard[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [stepUpBookingId, setStepUpBookingId] = useState<string | null>(null);
  const [addingCard, setAddingCard] = useState(false);
  const checkout = useEmbeddedCheckout();

  const loadMethods = useCallback(() => {
    fetch(METHODS_API)
      .then((res) => res.json())
      .then((data) => {
        setStripeReady(data.configured !== false);
        setCards(data.methods ?? []);
        setMethodsError(typeof data.error === "string" ? data.error : null);
      })
      .catch(() => {
        setStripeReady(true);
        setMethodsError("Saved cards could not be loaded. You can still add a card.");
      });
  }, []);

  async function removeCard(id: string) {
    setBusy(id);
    try {
      await fetch(`${METHODS_API}?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      loadMethods();
    } finally {
      setBusy(null);
    }
  }

  async function payBookingWithStepUp(
    bookingId: string,
    payload: PaymentStepUpPayload,
  ) {
    setBusy(bookingId);
    setError(null);
    try {
      const res = await fetch(`/api/client/bookings/${bookingId}/payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !checkout.openFromResponse(data)) {
        setError(data.error ?? "Could not start payment.");
        return;
      }
      setStepUpBookingId(null);
    } catch {
      setError("Could not start payment.");
    } finally {
      setBusy(null);
    }
  }

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(PAYMENTS_API);
      const data = await res.json();
      if (data.error) {
        setError(data.error);
        setPayments([]);
        return [] as PaymentListItemDto[];
      }
      const next = (data.payments ?? []) as PaymentListItemDto[];
      setPayments(next);
      return next;
    } catch {
      setError("Failed to load payment history.");
      setPayments([]);
      return [] as PaymentListItemDto[];
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshBilling = useCallback(async () => {
    const [methodsRes, nextPayments] = await Promise.all([
      fetch(METHODS_API).then((r) => r.json()).catch(() => null),
      loadPayments(),
    ]);
    if (methodsRes) {
      setStripeReady(methodsRes.configured !== false);
      setCards(methodsRes.methods ?? []);
      setMethodsError(typeof methodsRes.error === "string" ? methodsRes.error : null);
    }
    return { cardsCount: (methodsRes?.methods ?? []).length, payments: nextPayments };
  }, [loadPayments]);

  useEffect(() => {
    void refreshBilling();
  }, [refreshBilling]);

  const { banner, bannerTone, polling } = useCheckoutReturnPoll({
    load: refreshBilling,
    isReady: (value, state) => {
      if (state.kind === "setup") return value.cardsCount > 0;
      return value.payments.some((p) =>
        ["held", "held_dispute", "succeeded"].includes(p.status),
      );
    },
  });

  const invoices = useMemo(
    () => payments.map(mapPaymentToInvoice),
    [payments],
  );

  return (
    <div className="client-billing-page">
      <StripeCheckoutPanel
        clientSecret={checkout.clientSecret}
        publishableKey={checkout.publishableKey}
        sessionId={checkout.sessionId}
        title="Secure payment"
        onClose={checkout.close}
        onComplete={() => {
          checkout.close();
          void (async () => {
            for (let i = 0; i < 6; i += 1) {
              const result = await refreshBilling();
              if (result.cardsCount > 0) break;
              await new Promise((r) => setTimeout(r, 800));
            }
          })();
        }}
      />
      <PaymentStepUpDialog
        open={stepUpBookingId !== null}
        busy={busy === stepUpBookingId}
        onClose={() => setStepUpBookingId(null)}
        onConfirm={(payload) => {
          if (!stepUpBookingId) return;
          void payBookingWithStepUp(stepUpBookingId, payload);
        }}
      />
      <header className="client-billing-header">
        <h1 className="client-billing-title">Billing &amp; Payments</h1>
        <p className="client-billing-subtitle">
          Saved cards, escrow receipts, and downloadable invoice PDFs for your projects.
        </p>
      </header>

      {banner ? (
        <div
          className={
            bannerTone === "error"
              ? "client-billing-banner client-billing-banner--error"
              : "client-billing-banner"
          }
          role="status"
        >
          <p>{polling ? `${banner} (updating…)` : banner}</p>
        </div>
      ) : null}

      {error ? (
        <div className="client-billing-banner client-billing-banner--error" role="alert">
          <p>{error}</p>
          <button
            type="button"
            className="ras-btn-outline"
            onClick={() => void loadPayments()}
          >
            Retry
          </button>
        </div>
      ) : null}

      <section className="client-billing-panel">
        <div className="client-billing-panel-head">
          <h2 className="client-billing-panel-title">Saved payment methods</h2>
        </div>
        {stripeReady === null ? (
          <p className="client-billing-list-status">Loading saved cards…</p>
        ) : stripeReady === false ? (
          <p className="client-billing-list-status">
            Card payments are not enabled in this environment.
          </p>
        ) : (
          <>
            {methodsError ? (
              <p className="client-billing-list-status" role="alert">
                {methodsError}
              </p>
            ) : cards.length === 0 ? (
              <p className="client-billing-list-status">No cards on file.</p>
            ) : (
              <ul className="client-billing-invoice-list">
                {cards.map((card) => (
                  <li key={card.id} className="client-billing-invoice-row">
                    <div className="client-billing-invoice-copy">
                      <p className="client-billing-invoice-id">
                        {card.brand.toUpperCase()} •••• {card.last4}
                      </p>
                      <p className="client-billing-invoice-meta">
                        Expires {String(card.expMonth).padStart(2, "0")}/{card.expYear}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="ras-btn-outline"
                      disabled={busy === card.id}
                      onClick={() => void removeCard(card.id)}
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {addingCard ? (
              <div className="mt-4 space-y-2">
                <p className="client-billing-panel-subtitle">
                  Enter the card below. Stripe stores it — RAS never keeps the number.
                </p>
                <ClientSaveCardForm
                  onSaved={() => {
                    setAddingCard(false);
                    loadMethods();
                  }}
                  onCancel={() => setAddingCard(false)}
                />
              </div>
            ) : (
              <button
                type="button"
                className="ras-btn-primary"
                onClick={() => {
                  setError(null);
                  setAddingCard(true);
                }}
              >
                {cards.length > 0 ? "Add another payment method" : "Add payment method"}
              </button>
            )}
          </>
        )}
      </section>

      <section className="client-billing-panel">
        <div className="client-billing-invoices-head">
          <h2 className="client-billing-panel-title">Invoices</h2>
          <p className="client-billing-panel-subtitle">
            Receipts for every completed project.
          </p>
        </div>

        {loading ? (
          <p className="client-billing-list-status">Loading invoices…</p>
        ) : invoices.length === 0 ? (
          <p className="client-billing-list-status">
            No payments yet. They appear when a booking has an amount due.
          </p>
        ) : (
          <ul className="client-billing-invoice-list">
            {invoices.map((invoice, index) => (
              <li key={invoice.id} className="client-billing-invoice-row">
                <div className="client-billing-invoice-copy">
                  <p className="client-billing-invoice-id">{invoice.invoiceId}</p>
                  <p className="client-billing-invoice-meta">
                    {invoice.projectLabel} · {invoice.dateLabel}
                  </p>
                </div>
                <div className="client-billing-invoice-actions">
                  <p className="client-billing-invoice-amount">{invoice.amount}</p>
                  {payments[index]?.provider === "stripe" &&
                  ["pending", "failed"].includes(payments[index].status) ? (
                    <button
                      type="button"
                      className="ras-btn-primary"
                      disabled={busy === payments[index].bookingId}
                      onClick={() => setStepUpBookingId(payments[index].bookingId)}
                    >
                      Pay now
                    </button>
                  ) : payments[index]?.provider === "stripe" ? (
                    <span className="client-billing-invoice-meta">
                      {paymentStatusLabel(payments[index].status)}
                    </span>
                  ) : (
                    <span className="client-billing-invoice-meta">
                      {paymentStatusLabel(payments[index]?.status ?? "succeeded")}
                    </span>
                  )}
                  {["held", "held_dispute", "succeeded", "refunded"].includes(
                    payments[index]?.status ?? "",
                  ) ? (
                    <a
                      className="ras-btn-outline client-billing-pdf-btn"
                      href={`/api/client/payments/${invoice.paymentId}/invoice`}
                    >
                      <DownloadIcon />
                      PDF
                    </a>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
