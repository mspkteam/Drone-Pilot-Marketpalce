"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BookingStatusBadge } from "@/components/bookings/BookingStatusBadge";
import { useCheckoutReturnPoll } from "@/hooks/useCheckoutReturnPoll";
import { formatDisplayDateShort } from "@/lib/format/date";
import { bookingStatusFilterTabs } from "@/lib/ui/status-filter-tabs";
import { cn } from "@/lib/utils";
import type { BookingListItemDto, BookingStatus } from "@/types/booking";

const FILTERS = bookingStatusFilterTabs();

function formatAmount(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

export function ClientBookingsList() {
  const [filter, setFilter] = useState<BookingStatus | "all">("all");
  const [bookings, setBookings] = useState<BookingListItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/client/bookings");
    const data = await res.json();
    if (data.error) {
      setError(data.error);
      return [] as BookingListItemDto[];
    }
    const next = (data.bookings ?? []) as BookingListItemDto[];
    setBookings(next);
    setError(null);
    return next;
  }, []);

  useEffect(() => {
    load()
      .catch(() => setError("Failed to load bookings."))
      .finally(() => setLoading(false));
  }, [load]);

  const { banner, bannerTone, polling } = useCheckoutReturnPoll({
    load,
    isReady: () => true,
  });

  const visible = useMemo(() => {
    if (filter === "all") return bookings;
    return bookings.filter((booking) => booking.status === filter);
  }, [bookings, filter]);

  return (
    <div className="client-bookings-page">
      <header className="client-bookings-header">
        <div className="client-bookings-heading">
          <h1 className="client-bookings-title">Bookings</h1>
          <p className="client-bookings-subtitle">
            Track assigned pilots, escrow progress, and delivery status for each
            mission.
          </p>
        </div>
        <Link href="/dashboard/client/jobs" className="client-bookings-header-link">
          My projects →
        </Link>
      </header>

      <div className="client-bookings-filters-wrap">
        <div
          className="client-bookings-filters"
          role="tablist"
          aria-label="Filter bookings"
        >
          {FILTERS.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={filter === item.value}
              onClick={() => setFilter(item.value)}
              className={cn(
                "client-bookings-filter",
                filter === item.value && "client-bookings-filter--active",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="client-bookings-filters-divider" aria-hidden />
      </div>

      {banner ? (
        <p
          className={cn(
            "client-bookings-banner",
            bannerTone === "error" && "client-bookings-banner--error",
          )}
          role="status"
        >
          {polling ? `${banner} (updating…)` : banner}
        </p>
      ) : null}

      {error ? (
        <p className="client-bookings-banner client-bookings-banner--error" role="alert">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="client-bookings-muted">Loading bookings…</p>
      ) : visible.length === 0 ? (
        <div className="client-bookings-empty">
          <p className="client-bookings-empty-title">
            {filter === "all" ? "No bookings yet" : "No bookings in this view"}
          </p>
          <p className="client-bookings-muted">
            {filter === "all"
              ? "Accept a pilot proposal on one of your projects to create a booking."
              : "Try another status filter, or open My projects to review proposals."}
          </p>
          <Link href="/dashboard/client/jobs" className="client-bookings-link">
            View my projects →
          </Link>
        </div>
      ) : (
        <ul className="client-bookings-list">
          {visible.map((booking) => (
            <li key={booking.id}>
              <Link
                href={`/dashboard/client/bookings/${booking.id}`}
                className="client-bookings-card"
              >
                <div className="client-bookings-card-top">
                  <span className="client-bookings-card-title">
                    {booking.job.title}
                  </span>
                  <BookingStatusBadge status={booking.status as BookingStatus} />
                </div>
                <p className="client-bookings-card-pilot">
                  Pilot:{" "}
                  {booking.pilot.displayName?.trim() || "Assigned pilot"}
                </p>
                <p className="client-bookings-card-meta">
                  {booking.job.locationLabel} ·{" "}
                  {formatAmount(booking.agreedAmount, booking.currency)} · Updated{" "}
                  {formatDisplayDateShort(booking.updatedAt)}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
