"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  mergeFastForwardCards,
  PilotFastForwardCards,
} from "@/components/dashboard/pilot/subscription/PilotFastForwardCards";
import { PilotInstructorAddonSection } from "@/components/dashboard/pilot/subscription/PilotInstructorAddonSection";
import { PilotInstructorStudentSection } from "@/components/dashboard/pilot/subscription/PilotInstructorStudentSection";
import { StripeCheckoutPanel } from "@/components/stripe/StripeEmbeddedCheckout";
import { useEmbeddedCheckout } from "@/hooks/useEmbeddedCheckout";
import type { InstructorDashboardDto } from "@/lib/instructor/dashboard";
import type { InstructorProfilePreview } from "@/components/dashboard/pilot/subscription/PilotInstructorAddonSection";
import { SubscriptionStatusBadge } from "@/components/subscriptions/SubscriptionStatusBadge";
import type { InstructorAddonStatus } from "@/lib/membership/instructor-addon";
import { instructorMembershipDiscountUsd } from "@/lib/instructor/constants";
import {
  formatMembershipUsd,
  getFastForwardFeeUsd,
  getFastForwardTier,
  getPricingCodeForTierCode,
  getUpgradeDifferenceUsd,
  listPilotFastForwardTiers,
  PILOT_ANNUAL_MEMBERSHIP_BENEFITS,
  PILOT_ANNUAL_MEMBERSHIP_FEE_USD,
  PILOT_INSTRUCTOR_ADDON_FEE_USD,
} from "@/lib/membership/pilot-membership-catalog";
import { formatJobVisibilityDelay } from "@/lib/subscriptions/status";
import type { MembershipTierDto } from "@/types/membership";
import type {
  PilotSubscriptionDto,
  SubscriptionStatus,
} from "@/types/subscription";

export function PilotSubscriptionView() {
  const router = useRouter();
  const checkout = useEmbeddedCheckout();
  const [plans, setPlans] = useState<MembershipTierDto[]>([]);
  const [subscription, setSubscription] = useState<PilotSubscriptionDto | null>(
    null,
  );
  const [instructorStatus, setInstructorStatus] =
    useState<InstructorAddonStatus>("locked");
  const [instructorPeriodEnd, setInstructorPeriodEnd] = useState<string | null>(
    null,
  );
  const [instructorPreview, setInstructorPreview] = useState<InstructorProfilePreview>({
    displayName: "Pilot",
    bio: null,
    flightSchool: null,
    trainingLocation: null,
    averageRating: null,
  });
  const [instructorStudent, setInstructorStudent] = useState<
    InstructorDashboardDto["student"]
  >({
    instructorName: null,
    instructorId: null,
    instructorActive: false,
    myRequests: [],
    pendingInvites: [],
  });
  const [instructorCode, setInstructorCode] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [promoHint, setPromoHint] = useState<string | null>(null);
  const [promoMembershipOffUsd, setPromoMembershipOffUsd] = useState(0);
  const [promoValidating, setPromoValidating] = useState(false);
  const [instructorMembershipDueUsd, setInstructorMembershipDueUsd] = useState<
    number | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [invite, setInvite] = useState<{
    inviteCode: string;
    invitesThisYear: number;
    invitesForPromotion: number;
    inviteRewardPercent: number;
    rewardCapPercent: number;
    effectiveMembershipDiscountPercent: number;
    inviteeDiscountPercent: number;
  } | null>(null);

  async function load() {
    const [plansRes, subRes, instructorRes, dashboardRes, inviteRes] =
      await Promise.all([
        fetch("/api/pilot/subscription/plans"),
        fetch("/api/pilot/subscription"),
        fetch("/api/pilot/subscription/instructor"),
        fetch("/api/pilot/instructor"),
        fetch("/api/account/invite"),
      ]);
    const plansData = await plansRes.json();
    const subData = await subRes.json();
    const instructorData = await instructorRes.json();
    const dashboardData = await dashboardRes.json();
    const inviteData = await inviteRes.json();
    if (!inviteData.error && inviteData.inviteCode) {
      setInvite({
        inviteCode: inviteData.inviteCode,
        invitesThisYear: inviteData.invitesThisYear ?? 0,
        invitesForPromotion: inviteData.invitesForPromotion ?? 10,
        inviteRewardPercent: inviteData.inviteRewardPercent ?? 0,
        rewardCapPercent: inviteData.rewardCapPercent ?? 50,
        effectiveMembershipDiscountPercent:
          inviteData.effectiveMembershipDiscountPercent ?? 0,
        inviteeDiscountPercent: inviteData.inviteeDiscountPercent ?? 10,
      });
    }

    if (plansData.error) {
      setError(plansData.error);
    } else {
      setPlans(plansData.plans ?? []);
    }
    if (!subData.error) {
      setSubscription(subData.subscription ?? null);
    }
    if (!instructorData.error) {
      setInstructorStatus(instructorData.status ?? "locked");
      setInstructorPeriodEnd(
        instructorData.profile?.instructorAddonPeriodEnd ?? null,
      );
      if (instructorData.preview) {
        setInstructorPreview({
          displayName: instructorData.preview.displayName ?? "Pilot",
          bio: instructorData.preview.bio ?? null,
          flightSchool: instructorData.preview.flightSchool ?? null,
          trainingLocation: instructorData.preview.trainingLocation ?? null,
          averageRating: instructorData.preview.averageRating ?? null,
        });
      } else if (instructorData.profile?.displayName) {
        setInstructorPreview((prev) => ({
          ...prev,
          displayName: instructorData.profile.displayName,
          bio: instructorData.profile.bio ?? null,
        }));
      }
    }
    if (!dashboardData.error && dashboardData.student) {
      setInstructorStudent(dashboardData.student);
      if (dashboardData.student.instructorActive) {
        const instructorOff = instructorMembershipDiscountUsd(
          PILOT_ANNUAL_MEMBERSHIP_FEE_USD,
        );
        setInstructorMembershipDueUsd(
          Math.max(0, PILOT_ANNUAL_MEMBERSHIP_FEE_USD - instructorOff),
        );
      } else {
        setInstructorMembershipDueUsd(null);
      }
      if (subData.subscription?.instructorDiscountCode) {
        setInstructorCode(subData.subscription.instructorDiscountCode);
      }
    }
  }

  useEffect(() => {
    load()
      .catch(() => setError("Failed to load membership data."))
      .finally(() => setLoading(false));
    const checkout = new URLSearchParams(window.location.search).get("checkout");
    if (checkout === "success") {
      setSuccess(
        "Payment received. Your membership updates as soon as Stripe confirms — refresh in a few seconds if it has not changed yet.",
      );
      void new Promise((r) => setTimeout(r, 4000)).then(() => load().catch(() => undefined));
    } else if (checkout === "cancelled") {
      setError("Checkout was cancelled. No charge was made.");
    }
  }, []);

  const fastForwardCards = useMemo(
    () => mergeFastForwardCards(listPilotFastForwardTiers(), plans),
    [plans],
  );

  const a1PlanId = useMemo(
    () => plans.find((plan) => plan.code === "A1_STUDENT")?.id ?? null,
    [plans],
  );

  const currentTierCode = subscription?.plan.code ?? null;

  const membershipBaseDueUsd =
    instructorMembershipDueUsd ?? PILOT_ANNUAL_MEMBERSHIP_FEE_USD;
  const membershipDueWithPromoUsd = Math.max(
    0,
    Math.round((membershipBaseDueUsd - promoMembershipOffUsd) * 100) / 100,
  );

  async function handleApplyPromo() {
    setPromoHint(null);
    setPromoMembershipOffUsd(0);
    const code = promoCode.trim();
    if (!code) {
      setPromoHint("Enter a discount code.");
      return;
    }
    setPromoValidating(true);
    try {
      const res = await fetch("/api/discounts/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          scope: "membership",
          amountUsd: membershipBaseDueUsd,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPromoHint(data.error ?? "Invalid code.");
        return;
      }
      const off =
        typeof data.discountUsd === "number" ? Number(data.discountUsd) : 0;
      const due =
        typeof data.dueUsd === "number"
          ? Number(data.dueUsd)
          : Math.max(0, membershipBaseDueUsd - off);
      setPromoMembershipOffUsd(off);
      setPromoHint(
        off > 0
          ? `${data.code} applied — ${formatMembershipUsd(off)} off membership. Due ${formatMembershipUsd(due)}.`
          : `${data.code} is valid for this purchase.`,
      );
    } catch {
      setPromoHint("Could not validate code.");
    } finally {
      setPromoValidating(false);
    }
  }

  const upgradeExample = useMemo(() => {
    const targetTier = "A6_CAPTAIN";
    const targetFee = getFastForwardFeeUsd(targetTier);
    const targetLabel = getPricingCodeForTierCode(targetTier) ?? "A-6";

    if (!currentTierCode) {
      const creditTier = "A4_SENIOR_FLIGHT_OFFICER";
      return {
        targetLabel,
        targetFee,
        creditLabel: getPricingCodeForTierCode(creditTier) ?? "A-4",
        creditFee: getFastForwardFeeUsd(creditTier),
        difference: getUpgradeDifferenceUsd(creditTier, targetTier),
      };
    }

    return {
      targetLabel,
      targetFee,
      creditLabel: getPricingCodeForTierCode(currentTierCode) ?? currentTierCode,
      creditFee: getFastForwardFeeUsd(currentTierCode),
      difference: getUpgradeDifferenceUsd(currentTierCode, targetTier),
    };
  }, [currentTierCode]);

  async function handleSelectPlan(planId: string) {
    setError(null);
    setSuccess(null);
    setActionLoading(planId);
    try {
      const res = await fetch("/api/pilot/subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId,
          instructorCode: instructorCode.trim() || undefined,
          promoCode: promoCode.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to update membership.");
        return;
      }
      if (checkout.openFromResponse(data)) {
        return;
      }

      setSubscription(data.subscription);
      await load();
      if (data.enrolled) {
        const discount =
          typeof data.membershipDiscountUsd === "number"
            ? data.membershipDiscountUsd
            : 0;
        setSuccess(
          discount > 0
            ? `Membership enrolled (demo). Annual fee ${formatMembershipUsd(PILOT_ANNUAL_MEMBERSHIP_FEE_USD - discount)} after instructor discount.`
            : `Membership enrolled (demo). Annual fee ${formatMembershipUsd(PILOT_ANNUAL_MEMBERSHIP_FEE_USD)} recorded.`,
        );
      } else if (typeof data.upgradeFeeUsd === "number" && data.upgradeFeeUsd > 0) {
        setSuccess(
          `Fast Forward upgrade recorded (demo). One-time fee ${formatMembershipUsd(data.upgradeFeeUsd)}.`,
        );
      } else {
        setSuccess("Membership grade updated.");
      }
      router.refresh();
    } catch {
      setError("Failed to update membership.");
    } finally {
      setActionLoading(null);
    }
  }

  async function handleEnrollAnnual() {
    if (!a1PlanId) {
      setError("Starting grade plan is unavailable.");
      return;
    }
    await handleSelectPlan(a1PlanId);
  }

  async function handleCancel() {
    setError(null);
    setSuccess(null);
    setActionLoading("cancel");
    try {
      const res = await fetch("/api/pilot/subscription", { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to cancel.");
        return;
      }
      setSubscription(null);
      await load();
      router.refresh();
    } catch {
      setError("Failed to cancel.");
    } finally {
      setActionLoading(null);
    }
  }

  async function handleInstructor(active: boolean) {
    setError(null);
    setSuccess(null);
    setActionLoading(active ? "instructor-on" : "instructor-off");
    try {
      const res = await fetch("/api/pilot/subscription/instructor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          active,
          promoCode: active ? promoCode.trim() || undefined : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to update instructor add-on.");
        return;
      }
      if (checkout.openFromResponse(data)) {
        return;
      }
      setInstructorStatus(data.status);
      setInstructorPeriodEnd(data.profile?.instructorAddonPeriodEnd ?? null);
      if (data.preview) {
        setInstructorPreview((prev) => ({
          ...prev,
          ...data.preview,
          averageRating: data.preview.averageRating ?? prev.averageRating,
        }));
      }
      setSuccess(
        active
          ? `Instructor add-on activated. Opening Students…`
          : "Instructor add-on cancelled.",
      );
      if (active) {
        // Full reload so sidebar shows Students.
        window.location.assign("/dashboard/pilot/students");
        return;
      }
      router.refresh();
      await load();
    } catch {
      setError("Failed to update instructor add-on.");
    } finally {
      setActionLoading(null);
    }
  }

  const activePlan = subscription?.plan;
  const currentTitle = currentTierCode
    ? getFastForwardTier(currentTierCode)?.shortTitle
    : null;

  return (
    <div className="pilot-subscription-page">
      <StripeCheckoutPanel
        clientSecret={checkout.clientSecret}
        publishableKey={checkout.publishableKey}
        sessionId={checkout.sessionId}
        title="Membership payment"
        onClose={checkout.close}
        onComplete={() => {
          void load();
          router.refresh();
        }}
      />
      <section
        className="pilot-subscription-hero pilot-subscription-bracket-card"
        aria-label="Membership overview"
      >
        <div className="pilot-subscription-hero-row">
          <div>
            <p className="pilot-subscription-eyebrow">Business / Membership</p>
            <h1 className="pilot-subscription-title">
              Remote Air Service Membership Plans
            </h1>
            <p className="pilot-subscription-hero-lead">
              One annual membership. Fast Forward your grade with a one-time upgrade.
            </p>
          </div>
          <Link href="/pricing" className="pilot-subscription-plan-btn pilot-subscription-plan-btn--select">
            Compare grades
          </Link>
        </div>
      </section>

      <section
        className="pilot-subscription-info pilot-subscription-bracket-card"
        aria-label="Membership billing"
      >
        <ul className="pilot-subscription-info-list pilot-subscription-info-list--full">
          <li>
            All pilots pay the same annual membership fee of{" "}
            {formatMembershipUsd(PILOT_ANNUAL_MEMBERSHIP_FEE_USD)}.
          </li>
          <li>Upgrade (Fast Forward) fees are one-time payments only.</li>
          <li>Later upgrades: pay only the difference between Fast Forward fees.</li>
          <li>Membership is billed annually. Instructor is a separate annual add-on.</li>
        </ul>
      </section>

      {invite ? (
        <section
          className="pilot-subscription-info pilot-subscription-bracket-card"
          aria-label="Recruiting invite code"
        >
          <p className="pilot-subscription-current-eyebrow">Your invite code</p>
          <h2 className="pilot-subscription-current-title font-mono tracking-wide">
            {invite.inviteCode}
          </h2>
          <ul className="pilot-subscription-info-list pilot-subscription-info-list--full mt-3">
            <li>
              Invited members get {invite.inviteeDiscountPercent}% off membership
              for their first year.
            </li>
            <li>
              You earn {invite.inviteeDiscountPercent}% membership discount per
              successful invite (stacks up to {invite.rewardCapPercent}% for one
              year). Current reward: {invite.inviteRewardPercent}%.
            </li>
            <li>
              {invite.invitesThisYear}/{invite.invitesForPromotion} invites this
              year toward a grade promotion.
            </li>
            {invite.effectiveMembershipDiscountPercent > 0 ? (
              <li>
                Your effective invite membership discount:{" "}
                {invite.effectiveMembershipDiscountPercent}%.
              </li>
            ) : null}
          </ul>
          <p className="pilot-subscription-hero-lead mt-3">
            Share{" "}
            <span className="font-mono">
              /register?invite={invite.inviteCode}
            </span>
          </p>
        </section>
      ) : null}

      {error ? (
        <p className="pilot-subscription-banner" role="alert">
          {error}
        </p>
      ) : null}

      {success ? (
        <p className="pilot-subscription-banner pilot-subscription-banner--success" role="status">
          {success}
        </p>
      ) : null}

      {loading ? (
        <p className="pilot-subscription-loading">Loading membership…</p>
      ) : (
        <>
          {activePlan ? (
            <section
              className="pilot-subscription-current pilot-subscription-bracket-card"
              aria-label="Current membership"
            >
              <div className="pilot-subscription-current-head">
                <div>
                  <p className="pilot-subscription-current-eyebrow">
                    Current membership
                  </p>
                  <h2 className="pilot-subscription-current-title">
                    {activePlan.name}
                    {currentTitle ? ` · ${currentTitle}` : null}
                  </h2>
                  <p className="pilot-subscription-current-code">
                    Annual {formatMembershipUsd(PILOT_ANNUAL_MEMBERSHIP_FEE_USD)}
                    /year · Fast Forward{" "}
                    {formatMembershipUsd(getFastForwardFeeUsd(activePlan.code))}
                    {instructorStatus === "active"
                      ? ` · Instructor ${formatMembershipUsd(PILOT_INSTRUCTOR_ADDON_FEE_USD)}/year`
                      : ""}
                  </p>
                </div>
                <SubscriptionStatusBadge
                  status={subscription!.status as SubscriptionStatus}
                />
              </div>

              <dl className="pilot-subscription-current-grid">
                <div>
                  <dt>Job visibility</dt>
                  <dd>
                    {formatJobVisibilityDelay(activePlan.jobVisibilityDelayHours)}
                  </dd>
                </div>
                <div>
                  <dt>Bidding</dt>
                  <dd>
                    {activePlan.canApply
                      ? "Allowed"
                      : "View only (upgrade to A-2+)"}
                  </dd>
                </div>
                <div>
                  <dt>Client search</dt>
                  <dd>
                    {activePlan.sortOrder >= 3 ? "Visible" : "Hidden below A-3"}
                  </dd>
                </div>
                <div>
                  <dt>Instructor</dt>
                  <dd>
                    {instructorStatus === "active"
                      ? "Active"
                      : instructorStatus === "available"
                        ? "Eligible"
                        : "Locked (A-4+)"}
                  </dd>
                </div>
                <div>
                  <dt>Renews</dt>
                  <dd>
                    {new Date(subscription!.currentPeriodEnd).toLocaleDateString()}
                  </dd>
                </div>
              </dl>

              <p className="pilot-subscription-current-note">
                Demo mode: enrollment is recorded internally — no Stripe or card
                required.
              </p>

              <button
                type="button"
                className="pilot-subscription-btn-outline"
                disabled={actionLoading !== null}
                onClick={handleCancel}
              >
                {actionLoading === "cancel" ? "Cancelling…" : "Cancel membership"}
              </button>
            </section>
          ) : null}

          <section
            className="pilot-subscription-info pilot-subscription-bracket-card"
            aria-label="Promo code"
          >
            <label className="pilot-subscription-current-eyebrow" htmlFor="membership-promo">
              Discount / promo code
            </label>
            <div className="pilot-subscription-promo-row">
              <input
                id="membership-promo"
                className="pilot-subscription-promo-input"
                value={promoCode}
                onChange={(e) => {
                  setPromoCode(e.target.value.toUpperCase());
                  setPromoHint(null);
                  setPromoMembershipOffUsd(0);
                }}
                placeholder="e.g. MEMBER15"
                autoComplete="off"
              />
              <button
                type="button"
                className="pilot-subscription-btn-outline"
                disabled={promoValidating || !promoCode.trim()}
                onClick={() => void handleApplyPromo()}
              >
                {promoValidating ? "Checking…" : "Apply"}
              </button>
            </div>
            {promoHint ? (
              <p
                className={`pilot-subscription-promo-hint${promoMembershipOffUsd > 0 ? " pilot-subscription-promo-hint--ok" : ""}`}
                role="status"
              >
                {promoHint}
              </p>
            ) : (
              <p className="pilot-subscription-hero-lead mt-2">
                Apply a code to preview savings. It is charged at checkout for
                membership, Fast Forward, or instructor when the code allows that
                purchase.
              </p>
            )}
          </section>

          <section className="pilot-subscription-section" aria-label="Annual membership">
            <h2 className="pilot-subscription-section-title">
              Annual membership
              <span>Required for all pilots</span>
            </h2>
            <div className="pilot-subscription-annual pilot-subscription-bracket-card">
              <div className="pilot-subscription-annual-main">
                <p className="pilot-subscription-annual-price">
                  {formatMembershipUsd(membershipDueWithPromoUsd)}{" "}
                  <span>/ Year</span>
                </p>
                <p className="pilot-subscription-annual-copy">
                  Includes access to jobs, proposals, profile, and core benefits.
                  {instructorMembershipDueUsd != null &&
                  instructorMembershipDueUsd < PILOT_ANNUAL_MEMBERSHIP_FEE_USD
                    ? ` Instructor discount applied (was ${formatMembershipUsd(PILOT_ANNUAL_MEMBERSHIP_FEE_USD)}).`
                    : ""}
                  {promoMembershipOffUsd > 0
                    ? ` Promo saves ${formatMembershipUsd(promoMembershipOffUsd)} (was ${formatMembershipUsd(membershipBaseDueUsd)}).`
                    : ""}
                </p>
              </div>
              <ul className="pilot-subscription-annual-benefits">
                {PILOT_ANNUAL_MEMBERSHIP_BENEFITS.map((benefit) => (
                  <li key={benefit}>{benefit}</li>
                ))}
              </ul>
              {!subscription ? (
                <button
                  type="button"
                  className="pilot-subscription-plan-btn pilot-subscription-plan-btn--select pilot-subscription-annual-btn"
                  disabled={actionLoading !== null || !a1PlanId}
                  onClick={handleEnrollAnnual}
                >
                  {actionLoading === a1PlanId
                    ? "Enrolling…"
                    : `Enroll — ${formatMembershipUsd(membershipDueWithPromoUsd)}/year`}
                </button>
              ) : (
                <p className="pilot-subscription-annual-active" role="status">
                  Annual membership active
                </p>
              )}
            </div>
          </section>

          <section
            className="pilot-subscription-notice pilot-subscription-bracket-card"
            aria-label="Client visibility"
          >
            <p className="pilot-subscription-notice-title">
              Only A-3 and above pilots appear in client search results.
            </p>
            <p className="pilot-subscription-notice-copy">
              Upgrade to A-3 or higher to get visible to clients and grow your
              pilot opportunities.
            </p>
          </section>

          <section className="pilot-subscription-section" aria-label="Fast Forward upgrades">
            <h2 className="pilot-subscription-section-title">
              Fast Forward upgrades
              <span>One-time fee — start at a higher grade</span>
            </h2>
            <PilotFastForwardCards
              cards={fastForwardCards}
              currentTierCode={currentTierCode}
              hasActiveSubscription={subscription !== null}
              actionLoading={actionLoading}
              onSelectPlan={handleSelectPlan}
            />
          </section>

          <section
            className="pilot-subscription-diff pilot-subscription-bracket-card"
            aria-label="Upgrade difference"
          >
            <div>
              <h2 className="pilot-subscription-diff-title">
                Already upgraded? Pay only the difference.
              </h2>
              <p className="pilot-subscription-diff-copy">
                Upgrade anytime and only pay the difference between Fast Forward fees.
              </p>
            </div>
            <dl className="pilot-subscription-diff-grid">
              <div>
                <dt>{upgradeExample.targetLabel} upgrade fee</dt>
                <dd>{formatMembershipUsd(upgradeExample.targetFee)}</dd>
              </div>
              <div>
                <dt>Already paid {upgradeExample.creditLabel}</dt>
                <dd>— {formatMembershipUsd(upgradeExample.creditFee)}</dd>
              </div>
              <div>
                <dt>Amount due</dt>
                <dd>{formatMembershipUsd(upgradeExample.difference)}</dd>
              </div>
            </dl>
          </section>

          <PilotInstructorStudentSection
            instructorName={instructorStudent.instructorName}
            instructorActive={instructorStudent.instructorActive}
            myRequests={instructorStudent.myRequests}
            pendingInvites={instructorStudent.pendingInvites}
            onLinked={(payload) => {
              setInstructorStudent((prev) => ({
                ...prev,
                instructorName: payload.instructorName,
                instructorActive: true,
              }));
              setInstructorMembershipDueUsd(payload.membershipDueUsd);
              setSuccess(
                `Instructor linked. Basic membership due ${formatMembershipUsd(payload.membershipDueUsd)} (${formatMembershipUsd(payload.discountUsd)} off).`,
              );
            }}
            onChanged={() => {
              void load();
            }}
          />

          <PilotInstructorAddonSection
            status={instructorStatus}
            preview={instructorPreview}
            periodEnd={instructorPeriodEnd}
            actionLoading={
              actionLoading === "instructor-on" ||
              actionLoading === "instructor-off"
            }
            onActivate={() => handleInstructor(true)}
            onCancel={() => handleInstructor(false)}
          />

          <section
            className="pilot-subscription-uniform pilot-subscription-bracket-card"
            aria-label="Uniform policy"
          >
            <div>
              <h2 className="pilot-subscription-uniform-title">
                Uniform Wear &amp; Appearance Policy is required.
              </h2>
              <p className="pilot-subscription-uniform-copy">
                Uniform items are sold separately in the pilot shop. Policy review
                remains required for membership benefits.
              </p>
            </div>
            <Link href="/safety" className="pilot-subscription-btn-outline">
              View Policy
            </Link>
          </section>

          <section
            className="pilot-subscription-captains pilot-subscription-bracket-card"
            aria-label="Captain benefits"
          >
            <div>
              <h2 className="pilot-subscription-captains-title">Captain&apos;s Club</h2>
              <p className="pilot-subscription-captains-copy">
                Captain grade members appear on a public alphabetical list of
                active Captains, and unlock Black Polo Uniform Eligibility.
              </p>
            </div>
            <div>
              <h2 className="pilot-subscription-captains-title">
                Certificate / ID Card Handling
              </h2>
              <p className="pilot-subscription-captains-copy">
                Supports certificate history and downloads. ID cards are mailed
                after 30 approved membership days.
              </p>
            </div>
            <div>
              <h2 className="pilot-subscription-captains-title">Future Roadmap</h2>
              <p className="pilot-subscription-captains-copy">
                Remote Rescue Guidance Squadron, a Joint Search and Rescue venture,
                coming in late 2027
              </p>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
