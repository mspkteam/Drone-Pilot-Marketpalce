import Link from "next/link";
import { BookingDeliverySection } from "@/components/bookings/BookingDeliverySection";
import { BookingStatusActions } from "@/components/bookings/BookingStatusActions";
import { BookingStatusBadge } from "@/components/bookings/BookingStatusBadge";
import { BookingDisputeSection } from "@/components/disputes/BookingDisputeSection";
import { BookingPaymentSection } from "@/components/payments/BookingPaymentSection";
import { BookingReviewSection } from "@/components/reviews/BookingReviewSection";
import { formatDisplayDateTime } from "@/lib/format/date";
import type { BookingListItemDto } from "@/types/booking";

type ClientBookingDetailViewProps = {
  booking: BookingListItemDto;
  acceptedBanner?: boolean;
};

function formatWhen(iso: string | null): string {
  return formatDisplayDateTime(iso);
}

function formatMoney(amount: number, currency: string): string {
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

export function ClientBookingDetailView({
  booking,
  acceptedBanner = false,
}: ClientBookingDetailViewProps) {
  const pilotName = booking.pilot.displayName?.trim() || "Assigned pilot";
  const value = formatMoney(booking.agreedAmount, booking.currency);
  const messageHref = booking.conversationId
    ? `/dashboard/client/messages/${booking.conversationId}`
    : "/dashboard/client/messages";

  return (
    <div className="pilot-booking-page">
      <header className="pilot-booking-header">
        <Link href="/dashboard/client/bookings" className="pilot-booking-back">
          ← All bookings
        </Link>
        <p className="pilot-booking-eyebrow">WORKSPACE / BOOKINGS</p>
        <div className="pilot-booking-title-row">
          <h1 className="pilot-booking-title">{booking.job.title}</h1>
          <BookingStatusBadge status={booking.status} />
        </div>
        <p className="pilot-booking-meta">
          {pilotName}
          <span aria-hidden> · </span>
          {booking.job.locationLabel}
          <span aria-hidden> · </span>
          <span className="pilot-booking-value">{value}</span>
        </p>
      </header>

      {acceptedBanner ? (
        <p className="client-bookings-banner" role="status">
          Pilot accepted. Confirm the booking to proceed.
        </p>
      ) : null}

      {booking.conversationId ? (
        <div className="pilot-booking-actions-bar">
          <Link href={messageHref} className="pilot-booking-btn-outline">
            Message pilot
          </Link>
        </div>
      ) : null}

      <div className="pilot-booking-grid">
        <section className="pilot-booking-card">
          <h2 className="pilot-booking-card-title">Booking</h2>
          <dl className="pilot-booking-fields">
            <div>
              <dt>Pilot</dt>
              <dd>{pilotName}</dd>
            </div>
            <div>
              <dt>Value</dt>
              <dd className="pilot-booking-value">{value}</dd>
            </div>
            <div>
              <dt>Created</dt>
              <dd>{formatWhen(booking.createdAt)}</dd>
            </div>
            <div>
              <dt>Completed</dt>
              <dd>{formatWhen(booking.completedAt)}</dd>
            </div>
            <div>
              <dt>Scheduled start</dt>
              <dd>{formatWhen(booking.scheduledStartAt)}</dd>
            </div>
            <div>
              <dt>Scheduled end</dt>
              <dd>{formatWhen(booking.scheduledEndAt)}</dd>
            </div>
          </dl>
        </section>

        <section className="pilot-booking-card">
          <h2 className="pilot-booking-card-title">Status actions</h2>
          <p className="pilot-booking-help">
            Fund escrow first. After checkout, messaging opens and you can
            confirm the booking. Follow delivery, then leave a review when the
            mission is complete.
          </p>
          <BookingStatusActions
            bookingId={booking.id}
            status={booking.status}
            actor="client"
            apiBase="/api/client/bookings"
          />
        </section>
      </div>

      <div className="pilot-booking-theme">
        <BookingDeliverySection
          bookingId={booking.id}
          bookingStatus={booking.status}
          actor="client"
        />
        <BookingPaymentSection
          bookingId={booking.id}
          bookingStatus={booking.status}
          actor="client"
        />
        <div id="dispute">
          <BookingDisputeSection
            bookingId={booking.id}
            bookingStatus={booking.status}
            actor="client"
          />
        </div>
        <BookingReviewSection bookingId={booking.id} actor="client" />
      </div>
    </div>
  );
}
