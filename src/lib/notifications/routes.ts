import type { NotificationType } from "@/types/notification";
import type { UserRole } from "@/types/roles";
import { isAdminRole } from "@/types/roles";
import type { DashboardMode } from "@/lib/auth/dashboard-mode";

export type NotificationHrefContext = {
  hasPilotProfile?: boolean;
  dashboardMode?: DashboardMode | null;
};

function payloadId(
  payload: Record<string, unknown> | null,
  key: string,
): string | undefined {
  const value = payload?.[key];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function isPilotScopedPayload(
  type: NotificationType,
  payload: Record<string, unknown> | null,
): boolean {
  if (payloadId(payload, "orderId")) return true;
  if (payload?.membership === true) return true;
  if (payload?.instructor === true) return true;
  if (payload?.backgroundCheck === true) return true;
  if (payloadId(payload, "backgroundCheckId")) return true;
  if (payloadId(payload, "wingRequestId") && type !== "wing_request") return true;
  if (payloadId(payload, "certificateId")) return true;

  switch (type) {
    case "job_unlocked":
    case "bid_accepted":
    case "bid_rejected":
    case "verification_approved":
    case "verification_rejected":
    case "wing_earned":
    case "instructor_invite":
      return true;
    case "payment_update":
      return (
        payload?.payouts === true ||
        Boolean(payloadId(payload, "bookingId")) ||
        Boolean(payloadId(payload, "orderId"))
      );
    case "booking_status":
    case "booking_completed":
    case "review_received":
      return Boolean(payloadId(payload, "bookingId"));
    case "squadron_vote":
      return Boolean(payloadId(payload, "ballotId"));
    default:
      return false;
  }
}

function isAdminScopedNotification(
  type: NotificationType,
  payload: Record<string, unknown> | null,
): boolean {
  if (type === "wing_request") return true;
  if (type === "job_submitted" && payload?.adminReview === true) {
    return true;
  }
  if (type === "job_submitted" || type === "job_approved" || type === "job_rejected") {
    // Client copies stay client-scoped; staff copies use adminReview above.
    return false;
  }
  // Requester copies stay on the member dashboard; staff copies are admin-only.
  if (type === "support_chat") {
    return payload?.adminReview === true;
  }
  if (type === "dispute_update" && payloadId(payload, "disputeId")) {
    return true;
  }
  if (payload?.payouts === true && type === "payment_update") {
    // Admin "request payout" notices use payouts flag too; prefer mode.
    return false;
  }
  return false;
}

/**
 * Resolve which dashboard area to use for links.
 * Officers with a PilotProfile in Pilot mode (or opening pilot-scoped payloads)
 * get pilot hrefs so shop/jobs/messages deep-links work without a second account.
 */
export function resolveNotificationArea(
  role: UserRole,
  type: NotificationType,
  payload: Record<string, unknown> | null,
  context: NotificationHrefContext = {},
): "client" | "pilot" | "admin" | null {
  if (role === "client") return "client";
  if (role === "pilot") return "pilot";
  if (!isAdminRole(role)) return null;

  const hasPilotProfile = Boolean(context.hasPilotProfile);
  const mode = context.dashboardMode;

  if (isAdminScopedNotification(type, payload) && mode !== "pilot") {
    return "admin";
  }

  if (hasPilotProfile && mode === "pilot") {
    return "pilot";
  }

  if (hasPilotProfile && isPilotScopedPayload(type, payload)) {
    return "pilot";
  }

  if (mode === "management" || mode == null) {
    return "admin";
  }

  return "admin";
}

function welcomeHref(
  payload: Record<string, unknown> | null,
  role: UserRole,
  context: NotificationHrefContext,
): string | null {
  const area = resolveNotificationArea(role, "welcome", payload, context);

  if (payloadId(payload, "backgroundCheckId") && area === "pilot") {
    return "/dashboard/pilot/background-check";
  }
  if (payload?.backgroundCheck === true && area === "pilot") {
    return "/dashboard/pilot/background-check";
  }

  const orderId = payloadId(payload, "orderId");
  if (orderId && (area === "pilot" || Boolean(context.hasPilotProfile))) {
    return `/dashboard/pilot/shop/orders/${orderId}`;
  }

  if (payload?.membership === true && area === "pilot") {
    return "/dashboard/pilot/subscription";
  }
  if (payload?.instructor === true && area === "pilot") {
    return "/dashboard/pilot/instructor";
  }
  if (payload?.payouts === true && area === "pilot") {
    return "/dashboard/pilot/payouts";
  }

  const certificateId = payloadId(payload, "certificateId");
  if (certificateId && area === "pilot") return `/dashboard/pilot/certificates`;

  if (payload?.orgAppointment === true) {
    if (area === "admin" || area === "pilot") return "/dashboard/admin";
  }

  if (payloadId(payload, "pilotProfileId") && area === "pilot") {
    return "/dashboard/pilot/profile";
  }
  if (payloadId(payload, "pilotProfileId") && area === "admin") {
    return "/dashboard/admin/pilots";
  }

  if (area === "client") return "/dashboard/client/onboarding";
  if (area === "pilot") return "/dashboard/pilot/onboarding";
  if (area === "admin") return "/dashboard/admin";
  return null;
}

/** Resolve in-app path for a notification click (role + dashboard-mode aware). */
export function getNotificationHref(
  type: NotificationType,
  payload: Record<string, unknown> | null,
  role: UserRole,
  context: NotificationHrefContext = {},
): string | null {
  const area = resolveNotificationArea(role, type, payload, context);
  const jobId = payloadId(payload, "jobId");
  const bookingId = payloadId(payload, "bookingId");
  const conversationId = payloadId(payload, "conversationId");
  const disputeId = payloadId(payload, "disputeId");

  switch (type) {
    case "welcome":
      return welcomeHref(payload, role, context);

    case "payment_update":
      if (payload?.payouts === true && area === "admin") {
        return "/dashboard/admin/payments";
      }
      if (payload?.payouts === true && area === "pilot") {
        return "/dashboard/pilot/payouts";
      }
      if (payload?.membership === true && area === "pilot") {
        return "/dashboard/pilot/subscription";
      }
      if (payload?.instructor === true && area === "pilot") {
        return "/dashboard/pilot/instructor";
      }
      if (
        (payload?.backgroundCheck === true ||
          payloadId(payload, "backgroundCheckId")) &&
        area === "pilot"
      ) {
        return "/dashboard/pilot/background-check";
      }
      {
        const orderId = payloadId(payload, "orderId");
        if (orderId && area === "pilot") {
          return `/dashboard/pilot/shop/orders/${orderId}`;
        }
      }
      if (area === "client" && bookingId) {
        return `/dashboard/client/bookings/${bookingId}`;
      }
      if (area === "pilot" && bookingId) {
        return `/dashboard/pilot/bookings/${bookingId}`;
      }
      if (area === "client") return "/dashboard/client/payments";
      if (area === "pilot") return "/dashboard/pilot/payouts";
      return null;

    case "job_submitted":
      if (area === "admin") {
        return jobId
          ? `/dashboard/admin/jobs/${jobId}`
          : "/dashboard/admin/jobs";
      }
      if (area === "client" && jobId) {
        return `/dashboard/client/jobs/${jobId}`;
      }
      return area === "client" ? "/dashboard/client/jobs" : null;
    case "job_approved":
    case "job_rejected":
      if (area === "admin" && jobId) {
        return `/dashboard/admin/jobs/${jobId}`;
      }
      if (area === "client" && jobId) {
        return `/dashboard/client/jobs/${jobId}`;
      }
      return area === "client" ? "/dashboard/client/jobs" : null;

    case "job_unlocked":
      if (area === "pilot" && jobId) {
        return `/dashboard/pilot/jobs/${jobId}`;
      }
      return area === "pilot" ? "/dashboard/pilot/jobs" : null;

    case "bid_received":
      if (area === "client" && jobId) {
        return `/dashboard/client/jobs/${jobId}/offers`;
      }
      return area === "client" ? "/dashboard/client/jobs" : null;

    case "bid_accepted":
      if (area === "pilot" && bookingId) {
        return `/dashboard/pilot/bookings/${bookingId}`;
      }
      return area === "pilot" ? "/dashboard/pilot/contracts" : null;

    case "bid_rejected":
      if (area === "pilot" && jobId) {
        return `/dashboard/pilot/jobs/${jobId}`;
      }
      return area === "pilot" ? "/dashboard/pilot/jobs" : null;

    case "booking_status":
    case "booking_completed":
      if (payload?.payouts === true && area === "pilot") {
        return "/dashboard/pilot/payouts";
      }
      if (payload?.membership === true && area === "pilot") {
        return "/dashboard/pilot/subscription";
      }
      if (payload?.instructor === true && area === "pilot") {
        return "/dashboard/pilot/instructor";
      }
      if (payload?.backgroundCheck === true && area === "pilot") {
        return "/dashboard/pilot/background-check";
      }
      {
        const orderId = payloadId(payload, "orderId");
        if (orderId && area === "pilot") {
          return `/dashboard/pilot/shop/orders/${orderId}`;
        }
      }
      if (area === "client" && bookingId) {
        return `/dashboard/client/bookings/${bookingId}`;
      }
      if (area === "pilot" && bookingId) {
        return `/dashboard/pilot/bookings/${bookingId}#deliver`;
      }
      if (area === "client") return "/dashboard/client/bookings";
      if (area === "pilot") return "/dashboard/pilot/contracts";
      return null;

    case "review_received":
      if (area === "client" && bookingId) {
        return `/dashboard/client/bookings/${bookingId}`;
      }
      if (area === "pilot" && bookingId) {
        return `/dashboard/pilot/bookings/${bookingId}`;
      }
      if (area === "client") return "/dashboard/client/reviews";
      if (area === "pilot") return "/dashboard/pilot/reviews";
      return null;

    case "message_received":
      if (conversationId && area) {
        return `/dashboard/${area}/messages/${conversationId}`;
      }
      if (area) return `/dashboard/${area}/messages`;
      return null;

    case "dispute_update":
      if (area === "admin" && disputeId) {
        return `/dashboard/admin/disputes/${disputeId}`;
      }
      if (bookingId && area === "client") {
        return `/dashboard/client/bookings/${bookingId}`;
      }
      if (bookingId && area === "pilot") {
        return `/dashboard/pilot/bookings/${bookingId}#dispute`;
      }
      if (area === "client") return "/dashboard/client/disputes";
      if (area === "pilot") return "/dashboard/pilot/contracts";
      if (area === "admin") return "/dashboard/admin/disputes";
      return null;

    case "squadron_vote": {
      const ballotId = payloadId(payload, "ballotId");
      if (area === "pilot") {
        return ballotId
          ? `/dashboard/pilot/squadron-voting?ballot=${encodeURIComponent(ballotId)}`
          : "/dashboard/pilot/squadron-voting";
      }
      if (area === "admin" && disputeId) {
        return `/dashboard/admin/disputes/${disputeId}`;
      }
      if (area === "admin") return "/dashboard/admin/squadron-voting";
      if (bookingId && area === "client") {
        return `/dashboard/client/bookings/${bookingId}`;
      }
      return null;
    }

    case "verification_approved":
    case "verification_rejected":
      if (payloadId(payload, "wingRequestId") && area === "pilot") {
        return "/dashboard/pilot/verifications/request-wings";
      }
      return area === "pilot" ? "/dashboard/pilot/verifications" : null;

    case "wing_request":
      if (area === "admin") return "/dashboard/admin/verifications";
      if (area === "pilot") return "/dashboard/pilot/verifications/request-wings";
      return null;

    case "wing_earned":
      return area === "pilot" ? "/dashboard/pilot/achievements" : null;

    case "instructor_invite":
      return area === "pilot"
        ? "/dashboard/pilot/subscription#instructor-invites"
        : null;

    case "support_chat": {
      const supportChatId = payloadId(payload, "supportChatId");
      if (area === "admin" && supportChatId) {
        return `/dashboard/admin/support/${supportChatId}`;
      }
      if (supportChatId && area === "pilot") {
        return `/dashboard/pilot/support?chat=${encodeURIComponent(supportChatId)}`;
      }
      if (supportChatId && area === "client") {
        return `/dashboard/client?supportChat=${encodeURIComponent(supportChatId)}`;
      }
      return area === "admin" ? "/dashboard/admin/support" : null;
    }

    default:
      return null;
  }
}
