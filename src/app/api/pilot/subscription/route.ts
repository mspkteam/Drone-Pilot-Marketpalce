import { NextResponse } from "next/server";
import { requirePilotSession } from "@/lib/auth/require-pilot";
import {
  cancelPilotSubscription,
  getCurrentPilotSubscription,
  setPilotMembershipTier,
} from "@/lib/subscriptions/subscription";
import { getPilotProfileByUserId, isOnboardingComplete } from "@/lib/pilot/profile";
import { isStripeConfigured } from "@/lib/stripe/client";
import { createMembershipCheckout } from "@/lib/stripe/checkout";

export async function GET() {
  const authResult = await requirePilotSession();
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status },
    );
  }

  const profile = await getPilotProfileByUserId(authResult.userId);
  if (!profile || !isOnboardingComplete(profile)) {
    return NextResponse.json(
      { error: "Complete pilot onboarding first." },
      { status: 403 },
    );
  }

  const subscription = await getCurrentPilotSubscription(profile.id);
  return NextResponse.json({ subscription });
}

export async function POST(request: Request) {
  const authResult = await requirePilotSession();
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status },
    );
  }

  const profile = await getPilotProfileByUserId(authResult.userId);
  if (!profile || !isOnboardingComplete(profile)) {
    return NextResponse.json(
      { error: "Complete pilot onboarding first." },
      { status: 403 },
    );
  }

  try {
    const body = await request.json();
    const planId = body.planId as string | undefined;
    if (!planId) {
      return NextResponse.json({ error: "Plan ID is required." }, { status: 400 });
    }

    const promoCode =
      typeof body.promoCode === "string" ? body.promoCode : undefined;

    if (isStripeConfigured()) {
      const checkout = await createMembershipCheckout({
        userId: authResult.userId,
        pilotProfileId: profile.id,
        planId,
        instructorCode: body.instructorCode,
        promoCode,
        request,
      });
      if (checkout.ok) {
        return NextResponse.json({
          clientSecret: checkout.clientSecret,
          publishableKey: checkout.publishableKey,
          sessionId: checkout.sessionId,
        });
      }
      // Free enrollment (e.g. 100% discount) falls through to direct activation.
      if (!checkout.error.startsWith("Nothing to charge")) {
        return NextResponse.json({ error: checkout.error }, { status: checkout.status });
      }
    }

    let redeemDiscountId: string | null = null;
    if (promoCode?.trim()) {
      const { lookupDiscountCode } = await import("@/lib/discounts/codes");
      const promo = await lookupDiscountCode(promoCode, [
        "membership",
        "fast_forward",
      ]);
      if (!promo.ok) {
        return NextResponse.json({ error: promo.error }, { status: promo.status });
      }
      redeemDiscountId = promo.discount.id;
    }

    const result = await setPilotMembershipTier(profile.id, planId, body.instructorCode);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    if (redeemDiscountId) {
      const { recordDiscountRedemption } = await import("@/lib/discounts/codes");
      await recordDiscountRedemption(redeemDiscountId);
    }

    return NextResponse.json(
      {
        subscription: result.subscription,
        enrolled: result.enrolled,
        upgradeFeeUsd: result.upgradeFeeUsd,
        membershipDiscountUsd: result.membershipDiscountUsd,
      },
      { status: result.enrolled ? 201 : 200 },
    );
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
}

export async function DELETE() {
  const authResult = await requirePilotSession();
  if (!authResult.ok) {
    return NextResponse.json(
      { error: authResult.error },
      { status: authResult.status },
    );
  }

  const profile = await getPilotProfileByUserId(authResult.userId);
  if (!profile || !isOnboardingComplete(profile)) {
    return NextResponse.json(
      { error: "Complete pilot onboarding first." },
      { status: 403 },
    );
  }

  const result = await cancelPilotSubscription(profile.id);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ subscription: result.subscription });
}
