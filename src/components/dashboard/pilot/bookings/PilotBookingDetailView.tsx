import Link from "next/link";
import { BookingDeliverySection } from "@/components/bookings/BookingDeliverySection";
import { BookingStatusActions } from "@/components/bookings/BookingStatusActions";
import { BookingStatusBadge } from "@/components/bookings/BookingStatusBadge";
import { BookingDisputeSection } from "@/components/disputes/BookingDisputeSection";
import { BookingPaymentSection } from "@/components/payments/BookingPaymentSection";
import { BookingReviewSection } from "@/components/reviews/BookingReviewSection";
import {
  buildPilotContractActions,
  resolvePilotContractPhase,
} from "@/lib/bookings/contract-actions";
import { formatDisplayDateTime } from "@/lib/format/date";
import { formatContractId } from "@/lib/pilot/active-contracts-map";
import type { BookingListItemDto } from "@/types/booking";

type PilotBookingDetailViewProps = {
  booking: BookingListItemDto;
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

function actionClassName(tone: "gold" | "outline" | "danger"): string {
  switch (tone) {
    case "gold":
      return "pilot-booking-btn-gold";
    case "danger":
      return "pilot-booking-btn-danger";
    case "outline":
    default:
      return "pilot-booking-btn-outline";
  }
}

export function PilotBookingDetailView({ booking }: PilotBookingDetailViewProps) {
  const clientName =
    booking.client.companyName?.trim() || booking.client.contactName || "Client";
  const contractId = formatContractId(booking.id);
  const value = formatMoney(booking.agreedAmount, booking.currency);
  const detailHref = `/dashboard/pilot/bookings/${booking.id}`;
  const deliverHref = `${detailHref}#deliver`;
  const disputeHref = `${detailHref}#dispute`;
  const messageHref = booking.conversationId
    ? `/dashboard/pilot/messages/${booking.conversationId}`
    : "/dashboard/pilot/messages";

  const phase = resolvePilotContractPhase(
    booking.status,
    booking.deliveryStatus ?? null,
  );
  const actions = buildPilotContractActions({
    phase,
    detailHref,
    messageHref,
    deliverHref,
    disputeHref,
    canMessage: Boolean(booking.conversationId),
  }).filter((action) => action.id !== "view_contract");

  return (
    <div className="pilot-booking-page">
      <header className="pilot-booking-header pilot-booking-bracket">
        <Link href="/dashboard/pilot/contracts" className="pilot-booking-back">
          ← Back to Active Contracts
        </Link>
        <p className="pilot-booking-eyebrow">OPERATIONS / CONTRACTS</p>
        <div className="pilot-booking-title-row">
          <h1 className="pilot-booking-title">{booking.job.title}</h1>
          <BookingStatusBadge status={booking.status} />
        </div>
        <p className="pilot-booking-meta">
          <span>{contractId}</span>
          <span className="pilot-booking-meta-sep" aria-hidden>
            ·
          </span>
          <span>{clientName}</span>
          <span className="pilot-booking-meta-sep" aria-hidden>
            ·
          </span>
          <span>{booking.job.locationLabel}</span>
          <span className="pilot-booking-meta-sep" aria-hidden>
            ·
          </span>
          <span className="pilot-booking-value">{value}</span>
        </p>
      </header>

      {actions.length > 0 ? (
        <div className="pilot-booking-actions-bar">
          {actions.map((action) => (
            <Link
              key={action.id}
              href={action.href}
              className={actionClassName(action.tone)}
            >
              {action.label}
            </Link>
          ))}
        </div>
      ) : null}

      <div className="pilot-booking-grid">
        <section className="pilot-booking-card">
          <h2 className="pilot-booking-card-title">Contract</h2>
          <dl className="pilot-booking-fields">
            <div>
              <dt>Client</dt>
              <dd>{clientName}</dd>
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
            After the client checks out, messaging opens and you can start work.
            Submit deliverables for client approval — you cannot mark the job
            complete yourself. Request payout under Payouts after approval.
          </p>
          <div className="pilot-booking-status-actions">
            <BookingStatusActions
              bookingId={booking.id}
              status={booking.status}
              actor="pilot"
              apiBase="/api/pilot/bookings"
            />
          </div>
        </section>
      </div>

      <div className="pilot-booking-theme">
        <BookingDeliverySection
          bookingId={booking.id}
          bookingStatus={booking.status}
          actor="pilot"
        />
        <section className="pilot-booking-section" aria-label="Payment">
          <BookingPaymentSection
            bookingId={booking.id}
            bookingStatus={booking.status}
            actor="pilot"
          />
        </section>
        <BookingDisputeSection
          bookingId={booking.id}
          bookingStatus={booking.status}
          actor="pilot"
        />
        <BookingReviewSection bookingId={booking.id} actor="pilot" />
      </div>
    </div>
  );
}
