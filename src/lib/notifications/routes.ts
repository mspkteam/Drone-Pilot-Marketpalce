import type { NotificationType } from "@/types/notification";
import type { UserRole } from "@/types/roles";
import { isAdminRole } from "@/types/roles";

function payloadId(
  payload: Record<string, unknown> | null,
  key: string,
): string | undefined {
  const value = payload?.[key];
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function dashboardArea(
  role: UserRole,
): "client" | "pilot" | "admin" | null {
  if (role === "client") return "client";
  if (role === "pilot") return "pilot";
  if (isAdminRole(role)) return "admin";
  return null;
}

function welcomeHref(
  payload: Record<string, unknown> | null,
  role: UserRole,
): string | null {
  if (payloadId(payload, "backgroundCheckId") && role === "pilot") {
    return "/dashboard/pilot/background-check";
  }
  if (payload?.backgroundCheck === true && role === "pilot") {
    return "/dashboard/pilot/background-check";
  }

  const orderId = payloadId(payload, "orderId");
  if (orderId) return `/dashboard/pilot/shop/orders/${orderId}`;

  if (payload?.membership === true && role === "pilot") {
    return "/dashboard/pilot/subscription";
  }
  if (payload?.instructor === true && role === "pilot") {
    return "/dashboard/pilot/instructor";
  }
  if (payload?.payouts === true && role === "pilot") {
    return "/dashboard/pilot/payouts";
  }

  const certificateId = payloadId(payload, "certificateId");
  if (certificateId) return `/dashboard/pilot/certificates`;

  if (payloadId(payload, "pilotProfileId")) {
    return "/dashboard/pilot/profile";
  }

  const area = dashboardArea(role);
  if (area === "client") return "/dashboard/client/onboarding";
  if (area === "pilot") return "/dashboard/pilot/onboarding";
  if (area === "admin") return "/dashboard/admin";
  return null;
}

/** Resolve in-app path for a notification click (role-aware). */
export function getNotificationHref(
  type: NotificationType,
  payload: Record<string, unknown> | null,
  role: UserRole,
): string | null {
  const area = dashboardArea(role);
  const jobId = payloadId(payload, "jobId");
  const bookingId = payloadId(payload, "bookingId");
  const conversationId = payloadId(payload, "conversationId");
  const disputeId = payloadId(payload, "disputeId");
  const verificationId = payloadId(payload, "verificationId");

  switch (type) {
    case "welcome":
      return welcomeHref(payload, role);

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
      if (supportChatId && (area === "client" || area === "pilot")) {
        return `/dashboard/${area}`;
      }
      return area === "admin" ? "/dashboard/admin/support" : null;
    }

    default:
      return null;
  }
}
