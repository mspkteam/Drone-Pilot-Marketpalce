"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReviewReconsiderationDto } from "@/lib/reviews/reconsideration";

/** Client-facing free review reconsideration: keep or update. Nothing is deleted. */
export function ClientReconsiderationRequests() {
  const [requests, setRequests] = useState<ReviewReconsiderationDto[]>([]);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    fetch("/api/client/reviews/reconsideration")
      .then((res) => res.json())
      .then((data) => setRequests(data.requests ?? []))
      .catch(() => setError("Failed to load reconsideration requests."));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function respond(req: ReviewReconsiderationDto, decision: "keep" | "update") {
    setBusyId(req.id);
    setError(null);
    try {
      const res = await fetch(`/api/client/reviews/reconsideration/${req.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          ...(decision === "update"
            ? { rating: ratings[req.id] ?? req.previousRating }
            : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) setError(data.error ?? "Could not save your response.");
      else load();
    } catch {
      setError("Could not save your response.");
    } finally {
      setBusyId(null);
    }
  }

  const pending = requests.filter((r) => r.status === "pending");
  if (pending.length === 0 && !error) return null;

  return (
    <section className="client-reviews-reconsideration-panel" aria-labelledby="client-reconsideration-heading">
      <header className="client-reviews-reconsideration-header">
        <h2 id="client-reconsideration-heading" className="client-reviews-reconsideration-title">
          Review reconsideration
        </h2>
        <p className="client-bookings-muted">
          A pilot asked you to reconsider a review. Optional — keep it or update the
          rating. Nothing is removed without you.
        </p>
      </header>

      {error ? (
        <p className="client-bookings-banner client-bookings-banner--error" role="alert">
          {error}
        </p>
      ) : null}

      <ul className="client-bookings-list">
        {pending.map((req) => {
          const busy = busyId === req.id;
          return (
            <li key={req.id}>
              <article className="client-bookings-card">
                <div className="client-bookings-card-top">
                  <span className="client-bookings-card-title">
                    {req.pilotDisplayName}
                  </span>
                  <span className="client-bookings-card-meta">
                    Currently {req.previousRating}★
                  </span>
                </div>
                <p className="client-bookings-card-pilot">{req.jobTitle}</p>
                {req.pilotNote ? (
                  <p className="client-reviews-comment">“{req.pilotNote}”</p>
                ) : null}
                <div className="client-reviews-reconsideration-actions">
                  <label className="client-reviews-reconsideration-rating">
                    <span className="client-bookings-muted">New rating</span>
                    <select
                      aria-label="New rating"
                      className="client-reviews-reconsideration-select"
                      value={ratings[req.id] ?? req.previousRating}
                      onChange={(e) =>
                        setRatings((prev) => ({
                          ...prev,
                          [req.id]: Number(e.target.value),
                        }))
                      }
                      disabled={busy}
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n}★
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    className="client-reviews-btn client-reviews-btn--primary"
                    disabled={busy}
                    onClick={() => void respond(req, "update")}
                  >
                    Update rating
                  </button>
                  <button
                    type="button"
                    className="client-reviews-btn client-reviews-btn--ghost"
                    disabled={busy}
                    onClick={() => void respond(req, "keep")}
                  >
                    Keep as is
                  </button>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
