import type Stripe from "stripe";
import { prisma } from "@/lib/db";
import {
  getBackgroundCheckPayBlockReason,
} from "@/lib/background-check/rules";
import { getPilotActiveTier } from "@/lib/membership/membership";
import {
  getFastForwardFeeUsd,
  isInstructorEligibleTierCode,
} from "@/lib/membership/pilot-membership-catalog";
import {
  getCurrentPilotSubscription,
  previewMembershipDiscountUsd,
} from "@/lib/subscriptions/subscription";
import { stripeCardOnlySetupIntentParams } from "@/lib/stripe/card-only";
import { getAppBaseUrl, getStripe } from "@/lib/stripe/client";
import {
  embeddedCheckoutBaseParams,
  stripeCheckoutCreateError,
} from "@/lib/stripe/checkout-branding";
import { getStripePublishableKey } from "@/lib/stripe/connect";
import { STRIPE_CURRENCY, STRIPE_PRICES_CENTS } from "@/lib/stripe/config";
import { getOrCreateStripeCustomer } from "@/lib/stripe/customer";
import { fromCents, toCents } from "@/lib/stripe/money";
import {
  applyDiscountAcrossAmounts,
  lookupDiscountCode,
} from "@/lib/discounts/codes";

export type EmbeddedCheckoutResult =
  | { ok: true; clientSecret: string; sessionId: string; publishableKey: string }
  | { ok: false; error: string; status: 400 | 403 | 404 | 409 | 503 };

/** @deprecated alias — all checkouts are embedded now */
export type CheckoutResult = EmbeddedCheckoutResult;

type LineItem = Stripe.Checkout.SessionCreateParams.LineItem;

function line(name: string, cents: number): LineItem {
  return {
    quantity: 1,
    price_data: {
      currency: STRIPE_CURRENCY,
      unit_amount: cents,
      product_data: { name },
    },
  };
}

function appendCheckoutSessionId(url: string): string {
  const joiner = url.includes("?") ? "&" : "?";
  return `${url}${joiner}session_id={CHECKOUT_SESSION_ID}`;
}

function requirePublishableKey():
  | { ok: true; key: string }
  | { ok: false; error: string; status: 503 } {
  const key = getStripePublishableKey();
  if (!key) {
    return {
      ok: false,
      error: "Stripe publishable key is not configured.",
      status: 503,
    };
  }
  return { ok: true, key };
}

/**
 * Create an Embedded Checkout Session (ui_mode: embedded).
 * Returns client_secret for in-page Stripe Embedded Checkout — no hosted redirect.
 */
async function createSession(params: {
  userId: string;
  lineItems: LineItem[];
  metadata: Record<string, string>;
  returnPath: string;
  request?: Request;
  mode?: "payment" | "setup";
}): Promise<EmbeddedCheckoutResult> {
  const pk = requirePublishableKey();
  if (!pk.ok) return pk;

  const customer = await getOrCreateStripeCustomer(params.userId);
  const base = getAppBaseUrl(params.request);
  const mode = params.mode ?? "payment";
  const returnUrl = appendCheckoutSessionId(`${base}${params.returnPath}`);
  try {
    const session = await getStripe().checkout.sessions.create({
      ...embeddedCheckoutBaseParams(returnUrl, { mode }),
      mode,
      customer,
      ...(mode === "payment" ? { line_items: params.lineItems } : {}),
      ...(mode === "setup" ? { currency: STRIPE_CURRENCY } : {}),
      metadata: { ...params.metadata, userId: params.userId },
      ...(mode === "payment"
        ? {
            payment_intent_data: {
              metadata: { ...params.metadata, userId: params.userId },
            },
          }
        : {}),
    });

    if (!session.client_secret) {
      return {
        ok: false,
        error: "Stripe did not return an embedded checkout secret.",
        status: 400,
      };
    }
    return {
      ok: true,
      clientSecret: session.client_secret,
      sessionId: session.id,
      publishableKey: pk.key,
    };
  } catch (err) {
    return stripeCheckoutCreateError(err);
  }
}

/** Annual membership enrollment or Fast Forward upgrade. */
export async function createMembershipCheckout(input: {
  userId: string;
  pilotProfileId: string;
  planId: string;
  instructorCode?: string | null;
  promoCode?: string | null;
  request?: Request;
}): Promise<EmbeddedCheckoutResult> {
  const plan = await prisma.subscriptionPlan.findFirst({
    where: { id: input.planId, isActive: true },
  });
  if (!plan) return { ok: false, error: "Membership tier not found.", status: 404 };

  const existing = await getCurrentPilotSubscription(input.pilotProfileId);
  let kind: "membership" | "fast_forward";
  const buckets: Array<{
    key: string;
    scope: "membership" | "fast_forward";
    amountUsd: number;
    label: string;
  }> = [];

  if (!existing) {
    kind = "membership";
    const discountUsd = await previewMembershipDiscountUsd(
      input.pilotProfileId,
      input.instructorCode,
    );
    const membershipUsd = Math.max(
      0,
      fromCents(STRIPE_PRICES_CENTS.membership) - discountUsd,
    );
    if (membershipUsd > 0) {
      buckets.push({
        key: "membership",
        scope: "membership",
        amountUsd: membershipUsd,
        label: "Annual membership",
      });
    }
    const ffUsd = getFastForwardFeeUsd(plan.code ?? "");
    if (ffUsd > 0) {
      buckets.push({
        key: "ff",
        scope: "fast_forward",
        amountUsd: ffUsd,
        label: `Fast Forward ${plan.name ?? plan.code}`,
      });
    }
  } else {
    kind = "fast_forward";
    if (existing.subscriptionPlanId === plan.id) {
      return { ok: false, error: "You are already on this membership grade.", status: 409 };
    }
    if (plan.sortOrder <= existing.plan.sortOrder) {
      return {
        ok: false,
        error: "Fast Forward upgrades must move to a higher grade.",
        status: 409,
      };
    }
    const diff =
      getFastForwardFeeUsd(plan.code ?? "") -
      getFastForwardFeeUsd(existing.plan.code ?? "");
    if (diff > 0) {
      buckets.push({
        key: "ff",
        scope: "fast_forward",
        amountUsd: diff,
        label: `Fast Forward upgrade to ${plan.name ?? plan.code}`,
      });
    }
  }

  let discountCodeId = "";
  let discountCode = "";
  let priced = buckets.map((b) => ({ ...b }));

  if (input.promoCode?.trim()) {
    const lookupScopes =
      kind === "membership"
        ? (["membership", "fast_forward"] as const)
        : (["fast_forward"] as const);
    const promo = await lookupDiscountCode(input.promoCode, [...lookupScopes]);
    if (!promo.ok) {
      return { ok: false, error: promo.error, status: promo.status };
    }
    const applied = applyDiscountAcrossAmounts(promo.discount, priced);
    priced = priced.map((b) => ({
      ...b,
      amountUsd: applied.discounted[b.key] ?? b.amountUsd,
    }));
    discountCodeId = promo.discount.id;
    discountCode = promo.discount.code;
  }

  const items: LineItem[] = [];
  for (const row of priced) {
    const cents = toCents(row.amountUsd);
    if (cents > 0) items.push(line(row.label, cents));
  }

  if (items.length === 0) {
    return {
      ok: false,
      error: "Nothing to charge — use direct enrollment.",
      status: 400,
    };
  }

  return createSession({
    userId: input.userId,
    lineItems: items,
    metadata: {
      kind,
      pilotProfileId: input.pilotProfileId,
      planId: plan.id,
      instructorCode: input.instructorCode?.trim() ?? "",
      discountCodeId,
      discountCode,
    },
    returnPath: "/dashboard/pilot/subscription?checkout=success",
    request: input.request,
  });
}

export async function createInstructorCheckout(input: {
  userId: string;
  pilotProfileId: string;
  promoCode?: string | null;
  request?: Request;
}): Promise<EmbeddedCheckoutResult> {
  const profile = await prisma.pilotProfile.findUnique({
    where: { id: input.pilotProfileId },
    select: { instructorAddonActive: true },
  });
  if (!profile) return { ok: false, error: "Pilot profile not found.", status: 404 };
  const sub = await getCurrentPilotSubscription(input.pilotProfileId);
  if (!sub) {
    return {
      ok: false,
      error: "Active annual membership is required for Instructor.",
      status: 403,
    };
  }
  if (!isInstructorEligibleTierCode(sub.plan.code)) {
    return { ok: false, error: "Instructor add-on requires grade A-4 or higher.", status: 403 };
  }
  if (profile.instructorAddonActive) {
    return { ok: false, error: "Instructor add-on is already active.", status: 409 };
  }

  let amountUsd = fromCents(STRIPE_PRICES_CENTS.instructorAddon);
  let discountCodeId = "";
  let discountCode = "";
  if (input.promoCode?.trim()) {
    const promo = await lookupDiscountCode(input.promoCode, "instructor_addon");
    if (!promo.ok) {
      return { ok: false, error: promo.error, status: promo.status };
    }
    const applied = applyDiscountAcrossAmounts(promo.discount, [
      { key: "instructor", scope: "instructor_addon", amountUsd },
    ]);
    amountUsd = applied.discounted.instructor ?? amountUsd;
    discountCodeId = promo.discount.id;
    discountCode = promo.discount.code;
  }

  const cents = toCents(amountUsd);
  if (cents <= 0) {
    return {
      ok: false,
      error: "Nothing to charge — use direct enrollment.",
      status: 400,
    };
  }

  return createSession({
    userId: input.userId,
    lineItems: [line("Instructor add-on (annual)", cents)],
    metadata: {
      kind: "instructor",
      pilotProfileId: input.pilotProfileId,
      discountCodeId,
      discountCode,
    },
    returnPath: "/dashboard/pilot/instructor?checkout=success",
    request: input.request,
  });
}

export async function createBackgroundCheckCheckout(input: {
  userId: string;
  consent: boolean;
  request?: Request;
}): Promise<EmbeddedCheckoutResult> {
  const profile = await prisma.pilotProfile.findUnique({
    where: { userId: input.userId },
    include: { backgroundCheck: true },
  });
  if (!profile) return { ok: false, error: "Pilot profile not found.", status: 404 };
  const tier = await getPilotActiveTier(profile.id);
  const block = getBackgroundCheckPayBlockReason({
    profileApproved: profile.status === "approved",
    hasActiveMembership: tier != null,
    status: profile.backgroundCheck?.status,
    consentAccepted: input.consent,
  });
  if (block) return { ok: false, error: block, status: 400 };
  return createSession({
    userId: input.userId,
    lineItems: [line("Pilot background check", STRIPE_PRICES_CENTS.backgroundCheck)],
    metadata: { kind: "background_check", pilotProfileId: profile.id, consent: "1" },
    returnPath: "/dashboard/pilot/background-check?checkout=success",
    request: input.request,
  });
}

export async function createUniformOrderCheckout(input: {
  userId: string;
  orderId: string;
  request?: Request;
}): Promise<EmbeddedCheckoutResult> {
  const order = await prisma.uniformOrder.findFirst({
    where: { id: input.orderId, userId: input.userId },
  });
  if (!order) return { ok: false, error: "Order not found.", status: 404 };
  if (order.status !== "pending_payment" || order.paymentStatus !== "pending") {
    return { ok: false, error: "Order is not awaiting payment.", status: 400 };
  }
  return createSession({
    userId: input.userId,
    lineItems: [line(`Uniform order ${order.orderNumber}`, toCents(order.total))],
    metadata: { kind: "uniform_order", orderId: order.id },
    returnPath: `/dashboard/pilot/shop/orders/${order.id}?checkout=success`,
    request: input.request,
  });
}

function safeClientReturnPath(path: string | undefined, fallback: string): string {
  if (!path || !path.startsWith("/dashboard/client/")) return fallback;
  if (path.includes("://") || path.includes("//")) return fallback;
  return path;
}

/**
 * In-page card save. SetupIntent attaches the card to this user's Stripe
 * Customer as soon as they submit the form — no Checkout session to reconcile.
 */
export async function createClientCardSetupIntent(userId: string): Promise<
  | { ok: true; clientSecret: string; publishableKey: string }
  | { ok: false; error: string; status: 400 | 503 }
> {
  const publishableKey = getStripePublishableKey();
  if (!publishableKey) {
    return { ok: false, error: "Stripe publishable key is not configured.", status: 503 };
  }
  try {
    const customer = await getOrCreateStripeCustomer(userId);
    const intent = await getStripe().setupIntents.create({
      customer,
      usage: "off_session",
      metadata: { userId, kind: "client_setup" },
      ...stripeCardOnlySetupIntentParams,
    });
    if (!intent.client_secret) {
      return { ok: false, error: "Stripe did not return a card setup form.", status: 400 };
    }
    return { ok: true, clientSecret: intent.client_secret, publishableKey };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not start card setup.";
    console.error("[stripe/checkout] setup intent failed", message);
    return { ok: false, error: "Could not start card setup. Please try again.", status: 400 };
  }
}

/** Setup-mode Embedded Checkout so a client can save a card. */
export async function createClientSetupCheckout(input: {
  userId: string;
  request?: Request;
  /** Optional path under /dashboard/client/ (e.g. booking detail with ?setup=success). */
  returnPath?: string;
}): Promise<EmbeddedCheckoutResult> {
  return createSession({
    userId: input.userId,
    lineItems: [],
    metadata: { kind: "client_setup" },
    returnPath: safeClientReturnPath(
      input.returnPath,
      "/dashboard/client/payments?setup=success",
    ),
    request: input.request,
    mode: "setup",
  });
}

export type SavedCardDto = {
  id: string;
  brand: string;
  last4: string;
  expMonth: number;
  expYear: number;
};

function toSavedCardDto(pm: Stripe.PaymentMethod): SavedCardDto {
  return {
    id: pm.id,
    brand: pm.card?.brand ?? "card",
    last4: pm.card?.last4 ?? "????",
    expMonth: pm.card?.exp_month ?? 0,
    expYear: pm.card?.exp_year ?? 0,
  };
}

/**
 * After setup or pay-and-save Checkout, ensure the PaymentMethod is on the
 * user's Stripe Customer and User.stripeCustomerId matches the session customer.
 * Fixes empty "No cards on file" when Stripe saved the card on a mismatched customer.
 */
export async function persistClientCardFromCheckoutSession(
  session: Stripe.Checkout.Session,
  userId: string,
): Promise<SavedCardDto | null> {
  const stripe = getStripe();
  const sessionCustomerId =
    typeof session.customer === "string"
      ? session.customer
      : (session.customer?.id ?? null);

  // Prefer the customer Stripe actually used on this Checkout Session.
  if (sessionCustomerId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { stripeCustomerId: true },
    });
    if (user && user.stripeCustomerId !== sessionCustomerId) {
      await prisma.user.update({
        where: { id: userId },
        data: { stripeCustomerId: sessionCustomerId },
      });
    }
  }

  const customerId = sessionCustomerId ?? (await getOrCreateStripeCustomer(userId));

  let paymentMethodId: string | null = null;
  if (session.mode === "setup") {
    const setupIntentId =
      typeof session.setup_intent === "string"
        ? session.setup_intent
        : (session.setup_intent?.id ?? null);
    if (setupIntentId) {
      const si = await stripe.setupIntents.retrieve(setupIntentId);
      paymentMethodId =
        typeof si.payment_method === "string"
          ? si.payment_method
          : (si.payment_method?.id ?? null);
    }
  } else if (session.mode === "payment") {
    const paymentIntentId =
      typeof session.payment_intent === "string"
        ? session.payment_intent
        : (session.payment_intent?.id ?? null);
    if (paymentIntentId) {
      const pi = await stripe.paymentIntents.retrieve(paymentIntentId);
      paymentMethodId =
        typeof pi.payment_method === "string"
          ? pi.payment_method
          : (pi.payment_method?.id ?? null);
    }
  }

  if (!paymentMethodId) return null;

  const pm = await stripe.paymentMethods.retrieve(paymentMethodId);
  const owner = typeof pm.customer === "string" ? pm.customer : pm.customer?.id;
  let effectiveCustomer = customerId;
  if (!owner) {
    const alreadySaved = await findSameCard(customerId, pm);
    if (alreadySaved) {
      paymentMethodId = alreadySaved.id;
    } else {
      await stripe.paymentMethods.attach(paymentMethodId, { customer: customerId });
    }
  } else if (owner !== customerId) {
    // Card lives on another customer — point our user at that customer so list works.
    effectiveCustomer = owner;
    await prisma.user.update({
      where: { id: userId },
      data: { stripeCustomerId: owner },
    });
  } else {
    const alreadySaved = await findSameCard(customerId, pm);
    if (alreadySaved) {
      await stripe.paymentMethods.detach(pm.id).catch((err) => {
        console.error("[stripe/checkout] duplicate card detach failed", pm.id, err);
      });
      paymentMethodId = alreadySaved.id;
    }
  }

  try {
    await stripe.customers.update(effectiveCustomer, {
      invoice_settings: { default_payment_method: paymentMethodId },
    });
  } catch (err) {
    console.error("[stripe/checkout] default payment method update failed", err);
  }

  const attached = await stripe.paymentMethods.retrieve(paymentMethodId);
  if (attached.type !== "card") return null;
  return toSavedCardDto(attached);
}

function cardIdentity(pm: Stripe.PaymentMethod): string {
  const card = pm.card;
  if (card?.fingerprint) return card.fingerprint;
  return `${card?.brand ?? ""}:${card?.last4 ?? ""}:${card?.exp_month ?? 0}:${card?.exp_year ?? 0}`;
}

/** Same physical card already on this customer, if Stripe stored a second copy. */
async function findSameCard(
  customerId: string,
  pm: Stripe.PaymentMethod,
): Promise<Stripe.PaymentMethod | null> {
  if (pm.type !== "card") return null;
  const key = cardIdentity(pm);
  const list = await getStripe().paymentMethods.list({
    customer: customerId,
    type: "card",
    limit: 20,
  });
  return list.data.find((other) => other.id !== pm.id && cardIdentity(other) === key) ?? null;
}

async function listCardsOnCustomer(customerId: string): Promise<SavedCardDto[]> {
  const stripe = getStripe();
  const list = await stripe.paymentMethods.list({
    customer: customerId,
    type: "card",
    limit: 20,
  });
  const seen = new Set<string>();
  const kept: Stripe.PaymentMethod[] = [];
  for (const pm of list.data) {
    const key = cardIdentity(pm);
    if (seen.has(key)) {
      await stripe.paymentMethods.detach(pm.id).catch((err) => {
        console.error("[stripe/checkout] duplicate card detach failed", pm.id, err);
      });
      continue;
    }
    seen.add(key);
    kept.push(pm);
  }
  return kept.map(toSavedCardDto);
}

/** Attach cards from a few recent completed Checkout sessions that never got linked. */
async function attachCardsFromRecentCheckouts(userId: string, customerId: string) {
  const sessions = await getStripe().checkout.sessions.list({
    customer: customerId,
    limit: 3,
  });
  for (const session of sessions.data) {
    if (session.status !== "complete") continue;
    if (session.mode !== "setup" && session.mode !== "payment") continue;
    if (session.metadata?.userId && session.metadata.userId !== userId) continue;
    try {
      await persistClientCardFromCheckoutSession(session, userId);
    } catch (err) {
      console.error("[stripe/checkout] card sync failed", session.id, err);
    }
  }
}

export async function listClientPaymentMethods(userId: string): Promise<SavedCardDto[]> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, stripeCustomerId: true },
    });
    if (!user) return [];

    const customerId = user.stripeCustomerId ?? (await getOrCreateStripeCustomer(userId));
    const primary = await listCardsOnCustomer(customerId);
    if (primary.length > 0) return primary;

    try {
      await attachCardsFromRecentCheckouts(userId, customerId);
    } catch (err) {
      console.error("[stripe/checkout] card sync failed", err);
    }
    const afterSync = await listCardsOnCustomer(customerId);
    if (afterSync.length > 0) return afterSync;

    // Heal stale User.stripeCustomerId: card may already exist on another Customer
    // for this email from an earlier Checkout Session.
    if (!user.email) return [];
    const candidates = await getStripe().customers.list({ email: user.email, limit: 5 });
    for (const candidate of candidates.data) {
      if (candidate.id === customerId) continue;
      if (candidate.metadata?.userId && candidate.metadata.userId !== userId) {
        continue;
      }
      const cards = await listCardsOnCustomer(candidate.id);
      if (cards.length === 0) continue;
      await prisma.user.update({
        where: { id: userId },
        data: { stripeCustomerId: candidate.id },
      });
      return cards;
    }

    return [];
  } catch (err) {
    console.error("[stripe/checkout] list cards failed", err);
    return [];
  }
}

export async function detachClientPaymentMethod(userId: string, paymentMethodId: string) {
  const customerId = await getOrCreateStripeCustomer(userId);
  const pm = await getStripe().paymentMethods.retrieve(paymentMethodId);
  const owner = typeof pm.customer === "string" ? pm.customer : pm.customer?.id;
  if (owner !== customerId) return false;
  await getStripe().paymentMethods.detach(paymentMethodId);
  return true;
}
