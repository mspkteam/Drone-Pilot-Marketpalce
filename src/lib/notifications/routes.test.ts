import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getNotificationHref } from "@/lib/notifications/routes";

describe("getNotificationHref", () => {
  it("routes client job approval to job detail", () => {
    const href = getNotificationHref(
      "job_approved",
      { jobId: "job-1" },
      "client",
    );
    assert.equal(href, "/dashboard/client/jobs/job-1");
  });

  it("routes pilot job unlock to marketplace job detail", () => {
    const href = getNotificationHref(
      "job_unlocked",
      { jobId: "job-2" },
      "pilot",
    );
    assert.equal(href, "/dashboard/pilot/jobs/job-2");
  });

  it("routes pilot bid accepted to booking", () => {
    const href = getNotificationHref(
      "bid_accepted",
      { bookingId: "bk-1" },
      "pilot",
    );
    assert.equal(href, "/dashboard/pilot/bookings/bk-1");
  });

  it("routes pilot bid rejected to job", () => {
    const href = getNotificationHref(
      "bid_rejected",
      { jobId: "job-9" },
      "pilot",
    );
    assert.equal(href, "/dashboard/pilot/jobs/job-9");
  });

  it("routes message to conversation thread", () => {
    const href = getNotificationHref(
      "message_received",
      { conversationId: "conv-1" },
      "pilot",
    );
    assert.equal(href, "/dashboard/pilot/messages/conv-1");
  });

  it("routes uniform order payment_update payload", () => {
    const href = getNotificationHref(
      "payment_update",
      { orderId: "ord-1" },
      "pilot",
    );
    assert.equal(href, "/dashboard/pilot/shop/orders/ord-1");
  });

  it("routes membership payment_update to subscription", () => {
    const href = getNotificationHref(
      "payment_update",
      { membership: true },
      "pilot",
    );
    assert.equal(href, "/dashboard/pilot/subscription");
  });

  it("routes admin dispute to dispute detail", () => {
    const href = getNotificationHref(
      "dispute_update",
      { disputeId: "disp-1", bookingId: "bk-1" },
      "moderator",
    );
    assert.equal(href, "/dashboard/admin/disputes/disp-1");
  });

  it("routes wings request review notifications to Request Wings", () => {
    const href = getNotificationHref(
      "verification_approved",
      { wingRequestId: "wr-1" },
      "pilot",
    );
    assert.equal(href, "/dashboard/pilot/verifications/request-wings");
  });

  it("routes officer shop order to pilot path when they have a pilot profile", () => {
    const href = getNotificationHref(
      "payment_update",
      { orderId: "ord-9" },
      "admin",
      { hasPilotProfile: true, dashboardMode: "management" },
    );
    assert.equal(href, "/dashboard/pilot/shop/orders/ord-9");
  });

  it("routes officer in Pilot mode to pilot job unlock", () => {
    const href = getNotificationHref(
      "job_unlocked",
      { jobId: "job-9" },
      "admin",
      { hasPilotProfile: true, dashboardMode: "pilot" },
    );
    assert.equal(href, "/dashboard/pilot/jobs/job-9");
  });

  it("keeps officer wing_request on admin when in management mode", () => {
    const href = getNotificationHref(
      "wing_request",
      { wingRequestId: "wr-2" },
      "admin",
      { hasPilotProfile: true, dashboardMode: "management" },
    );
    assert.equal(href, "/dashboard/admin/verifications");
  });

  it("routes management promotion welcome to admin dashboard", () => {
    const href = getNotificationHref(
      "welcome",
      { orgAppointment: true, appointmentId: "appt-1" },
      "moderator",
      { hasPilotProfile: true, dashboardMode: "management" },
    );
    assert.equal(href, "/dashboard/admin");
  });

  it("routes officer messages to pilot inbox in Pilot mode", () => {
    const href = getNotificationHref(
      "message_received",
      { conversationId: "conv-9" },
      "moderator",
      { hasPilotProfile: true, dashboardMode: "pilot" },
    );
    assert.equal(href, "/dashboard/pilot/messages/conv-9");
  });

  it("routes pilot support reply to the referenced ticket", () => {
    const href = getNotificationHref(
      "support_chat",
      { supportChatId: "chat-1" },
      "pilot",
    );
    assert.equal(href, "/dashboard/pilot/support?chat=chat-1");
  });

  it("routes staff support alerts to the admin ticket", () => {
    const href = getNotificationHref(
      "support_chat",
      { supportChatId: "chat-1", adminReview: true },
      "admin",
      { hasPilotProfile: true, dashboardMode: "management" },
    );
    assert.equal(href, "/dashboard/admin/support/chat-1");
  });
});
