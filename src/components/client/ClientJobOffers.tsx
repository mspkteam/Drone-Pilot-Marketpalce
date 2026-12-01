"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApplicationStatusBadge } from "@/components/applications/ApplicationStatusBadge";
import { Button } from "@/components/ui/Button";
import { formatDisplayDateShort } from "@/lib/format/date";
import type { ApplicationStatus } from "@/types/application";
import type { ClientJobApplicationDto } from "@/types/booking";

type OffersResponse = {
  jobId: string;
  jobStatus: string;
  hasBooking: boolean;
  offers: ClientJobApplicationDto[];
  error?: string;
};

type ClientJobOffersProps = {
  jobId: string;
};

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

export function ClientJobOffers({ jobId }: ClientJobOffersProps) {
  const router = useRouter();
  const [data, setData] = useState<OffersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [acceptingId, setAcceptingId] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/client/jobs/${jobId}/applications`)
      .then((res) => res.json())
      .then((json) => {
        if (json.error) {
          setError(json.error);
        } else {
          setData(json);
          const offers = (json.offers ?? []) as ClientJobApplicationDto[];
          for (const offer of offers) {
            void fetch(
              `/api/client/jobs/${jobId}/applications/${offer.id}/view`,
              { method: "POST" },
            ).catch(() => {
              /* best-effort */
            });
          }
        }
      })
      .catch(() => setError("Failed to load offers."))
      .finally(() => setLoading(false));
  }, [jobId]);

  async function handleAccept(applicationId: string) {
    setError(null);
    setAcceptingId(applicationId);
    try {
      const res = await fetch(
        `/api/client/jobs/${jobId}/applications/${applicationId}/accept`,
        { method: "POST" },
      );
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Failed to accept offer.");
        return;
      }
      router.push(`/dashboard/client/bookings/${json.booking.id}?accepted=1`);
      router.refresh();
    } catch {
      setError("Failed to accept offer.");
    } finally {
      setAcceptingId(null);
    }
  }

  if (loading) {
    return <p className="client-bookings-muted">Loading offers…</p>;
  }

  if (error && !data) {
    return (
      <p className="client-bookings-banner client-bookings-banner--error" role="alert">
        {error}
      </p>
    );
  }

  if (!data) return null;

  if (data.hasBooking) {
    return (
      <p className="client-bookings-banner" role="status">
        A pilot has been assigned to this job.{" "}
        <Link href={`/dashboard/client/jobs/${jobId}`} className="client-bookings-link">
          View project
        </Link>{" "}
        or check{" "}
        <Link href="/dashboard/client/bookings" className="client-bookings-link">
          your bookings
        </Link>
        .
      </p>
    );
  }

  const submitted = data.offers.filter((o) => o.status === "submitted");

  return (
    <div className="client-offers-page">
      {error ? (
        <p className="client-bookings-banner client-bookings-banner--error" role="alert">
          {error}
        </p>
      ) : null}

      {submitted.length === 0 ? (
        <div className="client-bookings-empty">
          <p className="client-bookings-empty-title">No pending offers yet</p>
          <p className="client-bookings-muted">
            Pilots can bid once your project is open for proposals.
          </p>
        </div>
      ) : (
        <ul className="client-offers-list">
          {data.offers.map((offer) => (
            <li key={offer.id} className="client-offers-card">
              <div className="client-offers-card-top">
                <div>
                  <p className="client-bookings-card-title">
                    {offer.pilot.displayName}
                  </p>
                  <p className="client-bookings-card-pilot">
                    {[offer.pilot.locationCity, offer.pilot.locationRegion]
                      .filter(Boolean)
                      .join(", ") || "Location not set"}
                  </p>
                  <p className="client-bookings-card-meta">
                    {formatAmount(offer.proposedAmount, offer.currency)}
                    {offer.estimatedDeliveryDate
                      ? ` · Delivery ${formatDisplayDateShort(offer.estimatedDeliveryDate)}`
                      : ""}
                  </p>
                  {offer.message ? (
                    <p className="client-reviews-comment">{offer.message}</p>
                  ) : null}
                </div>
                <div className="client-offers-actions">
                  <ApplicationStatusBadge
                    status={offer.status as ApplicationStatus}
                  />
                  {offer.status === "submitted" ? (
                    <Button
                      type="button"
                      size="sm"
                      disabled={acceptingId !== null}
                      onClick={() => handleAccept(offer.id)}
                    >
                      {acceptingId === offer.id ? "Accepting…" : "Accept pilot"}
                    </Button>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
