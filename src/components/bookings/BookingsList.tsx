"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { BookingStatusBadge } from "@/components/bookings/BookingStatusBadge";
import { useCheckoutReturnPoll } from "@/hooks/useCheckoutReturnPoll";
import type { BookingListItemDto, BookingStatus } from "@/types/booking";

type BookingsListProps = {
  apiPath: "/api/client/bookings" | "/api/pilot/bookings";
  detailBase: "/dashboard/client/bookings" | "/dashboard/pilot/bookings";
  emptyMessage: string;
};

export function BookingsList({
  apiPath,
  detailBase,
  emptyMessage,
}: BookingsListProps) {
  const [bookings, setBookings] = useState<BookingListItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(apiPath);
    const data = await res.json();
    if (data.error) {
      setError(data.error);
      return [] as BookingListItemDto[];
    }
    const next = (data.bookings ?? []) as BookingListItemDto[];
    setBookings(next);
    setError(null);
    return next;
  }, [apiPath]);

  useEffect(() => {
    load()
      .catch(() => setError("Failed to load bookings."))
      .finally(() => setLoading(false));
  }, [load]);

  const { banner, bannerTone, polling } = useCheckoutReturnPoll({
    load,
    // List page is a soft landing — just refresh once fulfillment may have landed.
    isReady: () => true,
  });

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading bookings…</p>;
  }

  if (error) {
    return (
      <p className="text-sm text-destructive" role="alert">
        {error}
      </p>
    );
  }

  if (bookings.length === 0) {
    return (
      <div className="empty-state">
        {banner ? (
          <p className="mb-3 text-sm text-muted-foreground" role="status">
            {polling ? `${banner} (updating…)` : banner}
          </p>
        ) : null}
        <p className="text-muted-foreground">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {banner ? (
        <p
          className={
            bannerTone === "error"
              ? "text-sm text-destructive"
              : "rounded-lg border border-gold/30 bg-gold/10 px-4 py-3 text-sm text-gold-dark"
          }
          role="status"
        >
          {polling ? `${banner} (updating…)` : banner}
        </p>
      ) : null}
    <ul className="list-panel">
      {bookings.map((booking) => (
        <li key={booking.id}>
          <Link
            href={`${detailBase}/${booking.id}`}
            className="list-panel-row"
          >
            <div>
              <p className="font-medium">{booking.job.title}</p>
              <p className="text-sm text-muted-foreground">
                {booking.job.locationLabel} · {booking.currency}{" "}
                {booking.agreedAmount.toLocaleString()}
              </p>
            </div>
            <BookingStatusBadge status={booking.status as BookingStatus} />
          </Link>
        </li>
      ))}
    </ul>
    </div>
  );
}
