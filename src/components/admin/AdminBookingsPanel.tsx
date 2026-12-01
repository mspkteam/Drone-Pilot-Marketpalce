"use client";

import { useCallback, useEffect, useState } from "react";
import { BookingStatusBadge } from "@/components/bookings/BookingStatusBadge";
import { Button } from "@/components/ui/Button";
import { bookingStatusFilterTabs } from "@/lib/ui/status-filter-tabs";
import { cn } from "@/lib/utils";
import type { BookingListItemDto } from "@/types/booking";
import { type BookingStatus } from "@/types/booking";

const FILTERS = bookingStatusFilterTabs();

export function AdminBookingsPanel() {
  const [filter, setFilter] = useState<BookingStatus | "all">("all");
  const [bookings, setBookings] = useState<BookingListItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/bookings?status=${filter}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to load bookings.");
        setBookings([]);
      } else {
        setBookings(data.bookings ?? []);
      }
    } catch {
      setError("Failed to load bookings.");
      setBookings([]);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void load();
  }, [load]);

  async function setStatus(bookingId: string, status: BookingStatus) {
    setActingId(bookingId);
    setError(null);
    try {
      const res = await fetch(`/api/admin/bookings/${bookingId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Update failed.");
      } else {
        await load();
      }
    } catch {
      setError("Update failed.");
    } finally {
      setActingId(null);
    }
  }

  return (
    <div className="admin-queue-page">
      <div className="admin-queue-filters">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setFilter(f.value)}
            className={cn("filter-pill", filter === f.value && "filter-pill-active")}
          >
            {f.label}
          </button>
        ))}
        <Button type="button" variant="ghost" size="sm" onClick={() => void load()}>
          Refresh
        </Button>
      </div>

      {error ? (
        <p className="ras-alert ras-alert--danger" role="alert">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="admin-queue-muted">Loading bookings…</p>
      ) : bookings.length === 0 ? (
        <div className="admin-queue-empty">
          <p className="admin-queue-empty-title">No bookings in this queue</p>
          <p className="admin-queue-muted">Try another status filter.</p>
        </div>
      ) : (
        <ul className="admin-queue-list">
          {bookings.map((b) => (
            <li key={b.id} className="admin-queue-card">
              <div>
                <p className="admin-queue-card-title">{b.job.title}</p>
                <p className="admin-queue-card-meta">
                  {(b.pilot.displayName?.trim() || "Pilot")} ·{" "}
                  {b.client.contactName || "Client"}
                </p>
                <p className="admin-queue-card-sub">
                  {b.currency} {b.agreedAmount.toLocaleString()} · {b.job.locationLabel}
                </p>
              </div>
              <div className="admin-queue-card-actions">
                <BookingStatusBadge status={b.status} />
                {b.status !== "completed" && b.status !== "cancelled" ? (
                  <div className="flex flex-wrap gap-2">
                    {b.status === "pending" ? (
                      <Button
                        type="button"
                        size="sm"
                        disabled={actingId === b.id}
                        onClick={() => void setStatus(b.id, "confirmed")}
                      >
                        Confirm
                      </Button>
                    ) : null}
                    {b.status === "confirmed" ? (
                      <Button
                        type="button"
                        size="sm"
                        disabled={actingId === b.id}
                        onClick={() => void setStatus(b.id, "in_progress")}
                      >
                        Start
                      </Button>
                    ) : null}
                    {b.status === "in_progress" ? (
                      <Button
                        type="button"
                        size="sm"
                        disabled={actingId === b.id}
                        onClick={() => void setStatus(b.id, "completed")}
                      >
                        Complete
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={actingId === b.id}
                      onClick={() => void setStatus(b.id, "cancelled")}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
