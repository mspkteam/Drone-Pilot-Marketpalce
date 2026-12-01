import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildPilotContractActions,
  resolvePilotContractPhase,
} from "@/lib/bookings/contract-actions";

describe("pilot contract actions", () => {
  it("hides deliver work when the booking is completed", () => {
    const phase = resolvePilotContractPhase("completed", "approved");
    assert.equal(phase, "completed");

    const actions = buildPilotContractActions({
      phase,
      detailHref: "/detail",
      messageHref: "/messages",
      deliverHref: "/detail#deliver",
      disputeHref: "/detail#dispute",
    });

    assert.equal(
      actions.some((action) => action.id === "deliver" || action.id === "resubmit"),
      false,
    );
    assert.equal(
      actions.some((action) => action.id === "view_earnings"),
      true,
    );
    assert.equal(
      actions.some((action) => action.id === "payout_setup"),
      true,
    );
  });

  it("offers resubmit when revisions were requested", () => {
    const phase = resolvePilotContractPhase("in_progress", "rejected");
    assert.equal(phase, "revisions_requested");

    const actions = buildPilotContractActions({
      phase,
      detailHref: "/detail",
      messageHref: "/messages",
      deliverHref: "/detail#deliver",
      disputeHref: "/detail#dispute",
    });

    assert.equal(actions[0]?.id, "resubmit");
    assert.equal(actions[0]?.label, "Submit Revisions");
    assert.equal(actions[0]?.href, "/detail#deliver");
    assert.equal(
      actions.some((action) => action.label === "Complete Job"),
      false,
    );
  });

  it("shows waiting for client after delivery is submitted", () => {
    const phase = resolvePilotContractPhase("in_progress", "submitted");
    assert.equal(phase, "awaiting_review");

    const actions = buildPilotContractActions({
      phase,
      detailHref: "/detail",
      messageHref: "/messages",
      deliverHref: "/detail#deliver",
      disputeHref: "/detail#dispute",
    });

    assert.equal(
      actions.some((action) => action.label === "Complete Job"),
      false,
    );
    assert.equal(
      actions.some((action) => action.id === "awaiting_client"),
      true,
    );
    assert.equal(
      actions.some((action) => action.label === "View Submission"),
      true,
    );
  });

  it("hides Message Client when canMessage is false", () => {
    const actions = buildPilotContractActions({
      phase: "in_progress",
      detailHref: "/detail",
      messageHref: "/messages",
      deliverHref: "/detail#deliver",
      disputeHref: "/detail#dispute",
      canMessage: false,
    });
    assert.equal(
      actions.some((action) => action.id === "message"),
      false,
    );
  });

  it("still offers Open Dispute without a conversation", () => {
    const actions = buildPilotContractActions({
      phase: "completed",
      detailHref: "/detail",
      messageHref: "/messages",
      deliverHref: "/detail#deliver",
      disputeHref: "/detail#dispute",
      canMessage: false,
    });
    assert.equal(
      actions.some((action) => action.id === "dispute"),
      true,
    );
  });
});
