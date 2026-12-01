"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ClientReconsiderationRequests } from "@/components/reviews/ClientReconsiderationRequests";
import { StarRating } from "@/components/reviews/StarRating";
import { formatDisplayDateShort } from "@/lib/format/date";
import type { ReviewListItemDto } from "@/types/review";

export function ClientReviewsView() {
  const [reviews, setReviews] = useState<ReviewListItemDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/client/reviews")
      .then((res) => res.json())
      .then((data) => {
        if (data.error) setError(data.error);
        else setReviews(data.reviews ?? []);
      })
      .catch(() => setError("Failed to load reviews."))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="client-bookings-page">
      <header className="client-bookings-header">
        <div className="client-bookings-heading">
          <h1 className="client-bookings-title">Reviews</h1>
          <p className="client-bookings-subtitle">
            Reviews you have given and received on completed bookings.
          </p>
        </div>
        <Link href="/dashboard/client/bookings" className="client-bookings-header-link">
          Bookings →
        </Link>
      </header>

      <div className="client-reviews-reconsideration">
        <ClientReconsiderationRequests />
      </div>

      {error ? (
        <p className="client-bookings-banner client-bookings-banner--error" role="alert">
          {error}
        </p>
      ) : null}

      {loading ? (
        <p className="client-bookings-muted">Loading reviews…</p>
      ) : reviews.length === 0 ? (
        <div className="client-bookings-empty">
          <p className="client-bookings-empty-title">No reviews yet</p>
          <p className="client-bookings-muted">
            Complete a booking and leave a review from the booking detail page.
          </p>
          <Link href="/dashboard/client/bookings" className="client-bookings-link">
            View bookings →
          </Link>
        </div>
      ) : (
        <ul className="client-bookings-list">
          {reviews.map((review) => (
            <li key={review.id}>
              <article className="client-bookings-card client-reviews-card">
                <div className="client-bookings-card-top">
                  <span className="client-bookings-card-title">
                    {review.booking.job.title}
                  </span>
                  <Link
                    href={`/dashboard/client/bookings/${review.bookingId}`}
                    className="client-bookings-link"
                  >
                    View booking →
                  </Link>
                </div>
                <p className="client-bookings-card-pilot">
                  {review.direction === "given" ? "You reviewed" : "Review from"}{" "}
                  <strong>{review.targetLabel}</strong>
                  {review.direction === "received" ? (
                    <> · by {review.authorLabel}</>
                  ) : null}
                </p>
                <div className="client-reviews-rating-row">
                  <StarRating value={review.rating} />
                  <span className="client-bookings-card-meta">
                    {formatDisplayDateShort(review.createdAt)}
                  </span>
                </div>
                {review.comment ? (
                  <p className="client-reviews-comment">{review.comment}</p>
                ) : null}
              </article>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
