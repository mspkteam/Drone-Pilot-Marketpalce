import type Stripe from "stripe";
import { prisma } from "@/lib/db";
import { ensurePilotDraftProfile } from "@/lib/pilot/profile";
import { getStripe } from "@/lib/stripe/client";
import { resolveConnectStatus } from "@/lib/stripe/money";
import type { StripeConnectStatus } from "@/lib/stripe/config";
import { sendNotification } from "@/lib/notifications/notify";

function stripeErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === "object" && "message" in err) {
    const msg = String((err as { message?: unknown }).message ?? "");
    // Surface actionable Stripe guidance; keep generic otherwise.
    if (/Accounts v1|Accounts v2|feat_accounts_v1|dashboard\.stripe\.com/i.test(msg)) {
      return "Stripe Connect account creation needs Accounts v2 (or enable Accounts v1 in Stripe Dashboard → Developers → API policies).";
    }
    if (msg.length > 0 && msg.length < 220 && !/req_/i.test(msg)) {
      return msg;
    }
  }
  return fallback;
}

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
 * Uses Accounts v2 recipient accounts (marketplace transfers) + Account Sessions.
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
      // Stripe Connect recipient country must be an ISO-3166 alpha-2 code.
      const country = toConnectCountryCode(
        profile.locationCountry || profile.licenseCountry,
      );
      const account = await stripe.v2.core.accounts.create({
        contact_email: profile.user.email,
        display_name: profile.displayName || "Pilot",
        dashboard: "none",
        identity: {
          country,
          entity_type: "individual",
        },
        configuration: {
          recipient: {
            capabilities: {
              stripe_balance: {
                stripe_transfers: { requested: true },
              },
            },
          },
        },
        defaults: {
          currency: "usd",
          responsibilities: {
            fees_collector: "application",
            losses_collector: "application",
          },
        },
        metadata: {
          userId,
          pilotProfileId: profile.id,
        },
        include: ["configuration.recipient", "identity", "requirements"],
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
        error: stripeErrorMessage(
          err,
          "Could not create payout account. Try again shortly.",
        ),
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
    // Legacy Express / blocked v1 accounts — clear and recreate with Accounts v2.
    try {
      const profile = await prisma.pilotProfile.findFirst({
        where: { stripeConnectAccountId: ensured.accountId },
        select: { id: true, userId: true },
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
        if (!recreated.ok) return recreated;
      }
    } catch (migrateErr) {
      console.error("[stripe/connect] recreate for embedded failed", migrateErr);
    }
    return {
      ok: false,
      error: stripeErrorMessage(
        err,
        "Could not start in-app Stripe setup. Try again or contact support.",
      ),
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
        type: "payment_update",
        title: "Payouts enabled",
        body: "Your payout account is verified. Request release of held earnings under Payouts — an admin will run selected payouts.",
        payload: { payouts: true },
        forceEmail: true,
      });
      // Do not auto-transfer held escrow here. Pilots request; admins release.
    }
  }
  return status;
}

/** Refresh status for a pilot (used after embedded onboarding exit or page load). */
export async function refreshPilotConnectStatus(userId: string) {
  const state = await getPilotConnectState(userId);
  if (!state) return null;

  // No Connect account ⇒ always not_started (heal stale restricted/pending rows).
  if (!state.accountId) {
    if (state.status !== "not_started") {
      await prisma.pilotProfile.update({
        where: { id: state.pilotProfileId },
        data: { stripeConnectStatus: "not_started" },
      });
      return { ...state, status: "not_started" as const };
    }
    return state;
  }

  try {
    await syncConnectAccount(state.accountId);
  } catch (err) {
    console.error("[stripe/connect] refresh failed", state.accountId, err);
  }
  return getPilotConnectState(userId);
}

/**
 * Disconnect Stripe Connect from the pilot profile so they can reconnect later.
 * Clears local linkage; Stripe account remains on Stripe (no destructive delete).
 */
export async function disconnectPilotConnectAccount(userId: string): Promise<
  | { ok: true; status: StripeConnectStatus }
  | { ok: false; error: string; status: 404 | 400 }
> {
  const profile = await prisma.pilotProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      stripeConnectAccountId: true,
      stripeConnectStatus: true,
    },
  });
  if (!profile) {
    return { ok: false, error: "Pilot profile not found.", status: 404 };
  }
  if (!profile.stripeConnectAccountId) {
    return { ok: false, error: "No payout account is connected.", status: 400 };
  }

  await prisma.pilotProfile.update({
    where: { id: profile.id },
    data: {
      stripeConnectAccountId: null,
      stripeConnectStatus: "not_started",
    },
  });

  await sendNotification({
    userId,
    type: "payment_update",
    title: "Payout account disconnected",
    body: "Your Stripe payout account was disconnected. Connect again when you are ready to receive job earnings.",
    payload: { payouts: true },
    forceEmail: true,
  });

  return { ok: true, status: "not_started" };
}

export function getStripePublishableKey(): string | null {
  return process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.trim() || null;
}

/**
 * Connect recipient country for this marketplace platform.
 * Stripe sandbox currently allows stripe_transfers only in supported acquiring
 * countries (US works; PK does not) — always use US for payout accounts.
 */
export function toConnectCountryCode(_value?: string | null): string {
  return "us";
}
