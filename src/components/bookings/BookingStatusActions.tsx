"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getAvailableBookingActions } from "@/lib/bookings/status";
import type { BookingActor } from "@/lib/bookings/status";
import { isPaidEscrowStatus } from "@/lib/payments/escrow-status";
import type { BookingStatus } from "@/types/booking";

type BookingStatusActionsProps = {
  bookingId: string;
  status: BookingStatus;
  actor: BookingActor;
  apiBase: "/api/client/bookings" | "/api/pilot/bookings";
};

export function BookingStatusActions({
  bookingId,
  status,
  actor,
  apiBase,
}: BookingStatusActionsProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const [paymentReady, setPaymentReady] = useState(false);
  const [escrowFunded, setEscrowFunded] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function loadPayment() {
      try {
        const res = await fetch(`${apiBase}/${bookingId}/payment`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (cancelled) return;
        const paymentStatus =
          typeof data.payment?.status === "string" ? data.payment.status : null;
        setEscrowFunded(!data.payment || isPaidEscrowStatus(paymentStatus));
      } catch {
        if (!cancelled) setEscrowFunded(true);
      } finally {
        if (!cancelled) setPaymentReady(true);
      }
    }
    void loadPayment();
    return () => {
      cancelled = true;
    };
  }, [apiBase, bookingId]);

  const actions = getAvailableBookingActions(actor, status).filter((action) => {
    if (escrowFunded) return true;
    return action.action !== "confirmed" && action.action !== "in_progress";
  });

  if (!paymentReady) {
    return <p className="ras-help">Checking checkout status…</p>;
  }

  if (actions.length === 0) {
    if (!escrowFunded && (status === "pending" || status === "confirmed")) {
      return (
        <p className="ras-help">
          Checkout is required before this booking can continue. Messaging opens
          after the client funds escrow.
        </p>
      );
    }
    return null;
  }

  async function handleAction(nextStatus: BookingStatus) {
    setError(null);
    setLoading(nextStatus);
    try {
      const res = await fetch(`${apiBase}/${bookingId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to update booking.");
        return;
      }
      router.refresh();
    } catch {
      setError("Failed to update booking.");
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="space-y-3">
      {error ? (
        <p className="ras-danger text-sm" role="alert">
          {error}
        </p>
      ) : null}
      {!escrowFunded ? (
        <p className="ras-help">
          Checkout is required before this booking can continue. Messaging opens
          after the client funds escrow.
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {actions.map(({ action, label }) => (
          <button
            key={action}
            type="button"
            className={action === "cancelled" ? "ras-btn-danger" : "ras-btn-primary"}
            disabled={loading !== null}
            onClick={() => handleAction(action)}
          >
            {loading === action ? "Updating…" : label}
          </button>
        ))}
      </div>
    </div>
  );
}
