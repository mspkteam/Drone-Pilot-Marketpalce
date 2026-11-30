import type Stripe from "stripe";
import { prisma } from "@/lib/db";
import { ensurePilotDraftProfile } from "@/lib/pilot/profile";
import { getStripe } from "@/lib/stripe/client";
import { resolveConnectStatus } from "@/lib/stripe/money";
import type { StripeConnectStatus } from "@/lib/stripe/config";
import { sendNotification } from "@/lib/notifications/notify";

export async function getPilotConnectState(userId: string) {
  const profile = await prisma.pilotProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      stripeConnectAccountId: true,
      stripeConnectStatus: true,
    },
  });
  if (!profile) return null;
  return {
    pilotProfileId: profile.id,
    accountId: profile.stripeConnectAccountId,
    status: (profile.stripeConnectStatus || "not_started") as StripeConnectStatus,
  };
}

/**
 * Ensure a connected account exists for embedded onboarding (no Stripe-hosted redirect).
 * Uses controller-based accounts so Account Session + Connect embedded components work in-app.
 */
export async function ensurePilotConnectAccount(
  userId: string,
): Promise<
  | { ok: true; accountId: string; status: StripeConnectStatus }
  | { ok: false; error: string; status: 404 | 500 }
> {
  await ensurePilotDraftProfile(userId);
  const profile = await prisma.pilotProfile.findUnique({
    where: { userId },
    include: { user: { select: { email: true } } },
  });
  if (!profile) {
    return { ok: false, error: "Pilot profile not found.", status: 404 };
  }

  const stripe = getStripe();
  let accountId = profile.stripeConnectAccountId;

  if (!accountId) {
    try {
      const account = await stripe.accounts.create({
        country: "US",
        email: profile.user.email,
        business_type: "individual",
        controller: {
          losses: { payments: "application" },
          fees: { payer: "application" },
          stripe_dashboard: { type: "none" },
          requirement_collection: "application",
        },
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true },
        },
        metadata: { userId, pilotProfileId: profile.id },
      });
      accountId = account.id;
      await prisma.pilotProfile.update({
        where: { id: profile.id },
        data: {
          stripeConnectAccountId: accountId,
          stripeConnectStatus: "pending",
        },
      });
    } catch (err) {
      console.error("[stripe/connect] account create failed", err);
      return {
        ok: false,
        error: "Could not create payout account. Try again shortly.",
        status: 500,
      };
    }
  }

  return {
    ok: true,
    accountId,
    status: (profile.stripeConnectStatus || "pending") as StripeConnectStatus,
  };
}

/** Create an Account Session client_secret for embedded Connect onboarding. */
export async function createConnectAccountSession(
  userId: string,
): Promise<
  | { ok: true; clientSecret: string; accountId: string }
  | { ok: false; error: string; status: 404 | 500 }
> {
  const ensured = await ensurePilotConnectAccount(userId);
  if (!ensured.ok) return ensured;

  const stripe = getStripe();
  try {
    const session = await stripe.accountSessions.create({
      account: ensured.accountId,
      components: {
        account_onboarding: { enabled: true },
      },
    });
    return {
      ok: true,
      clientSecret: session.client_secret,
      accountId: ensured.accountId,
    };
  } catch (err) {
    console.error("[stripe/connect] account session failed", err);
    // Legacy Express accounts can't use embedded Account Sessions — recreate as controller account.
    try {
      const existing = await stripe.accounts.retrieve(ensured.accountId);
      if (existing.type === "express") {
        const profile = await prisma.pilotProfile.findFirst({
          where: { stripeConnectAccountId: ensured.accountId },
          include: { user: { select: { email: true, id: true } } },
        });
        if (profile) {
          await prisma.pilotProfile.update({
            where: { id: profile.id },
            data: {
              stripeConnectAccountId: null,
              stripeConnectStatus: "not_started",
            },
          });
          const recreated = await ensurePilotConnectAccount(profile.userId);
          if (recreated.ok) {
            const session = await stripe.accountSessions.create({
              account: recreated.accountId,
              components: { account_onboarding: { enabled: true } },
            });
            return {
              ok: true,
              clientSecret: session.client_secret,
              accountId: recreated.accountId,
            };
          }
        }
      }
    } catch (migrateErr) {
      console.error("[stripe/connect] express→embedded migrate failed", migrateErr);
    }
    return {
      ok: false,
      error:
        "Could not start in-app Stripe setup. Try again or contact support.",
      status: 500,
    };
  }
}

/** @deprecated Prefer createConnectAccountSession for embedded onboarding. */
export async function createConnectOnboardingLink(
  userId: string,
  _request?: Request,
): Promise<
  | { ok: true; url: string; accountId: string }
  | { ok: false; error: string; status: 404 | 500 }
> {
  const session = await createConnectAccountSession(userId);
  if (!session.ok) return session;
  return {
    ok: false,
    error: "Redirect onboarding is disabled. Use in-app Stripe Connect setup.",
    status: 500,
  };
}

/** Pull latest account state from Stripe and persist it. */
export async function syncConnectAccount(
  accountOrId: Stripe.Account | string,
): Promise<StripeConnectStatus | null> {
  const account =
    typeof accountOrId === "string"
      ? await getStripe().accounts.retrieve(accountOrId)
      : accountOrId;

  const profile = await prisma.pilotProfile.findUnique({
    where: { stripeConnectAccountId: account.id },
    select: { id: true, userId: true, stripeConnectStatus: true },
  });
  if (!profile) return null;

  const status = resolveConnectStatus(account);
  if (status !== profile.stripeConnectStatus) {
    await prisma.pilotProfile.update({
      where: { id: profile.id },
      data: { stripeConnectStatus: status },
    });
    if (status === "complete") {
      await sendNotification({
        userId: profile.userId,
        type: "welcome",
        title: "Payouts enabled",
        body: "Your payout account is verified. Held job payments will now be released.",
      });
      const { releaseHeldPaymentsForPilot } = await import("@/lib/stripe/escrow");
      await releaseHeldPaymentsForPilot(profile.id);
    }
  }
  return status;
}

/** Refresh status for a pilot (used after embedded onboarding exit or page load). */
export async function refreshPilotConnectStatus(userId: string) {
  const state = await getPilotConnectState(userId);
  if (!state?.accountId) return state;
  await syncConnectAccount(state.accountId);
  return getPilotConnectState(userId);
}

export function getStripePublishableKey(): string | null {
  return process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim() || null;
}
