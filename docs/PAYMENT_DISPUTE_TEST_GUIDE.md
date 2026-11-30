# How to test payments & disputes (Stripe test mode)

Use production URL `https://drone-pilot-marketpalce.vercel.app` (or local with Stripe CLI). Card: `4242 4242 4242 4242`.

## Security checks (already automated)

```bash
npm run security:check
# includes payment-security.test.ts
```

Manual probes:

| Call | Expect |
| --- | --- |
| `POST /api/stripe/webhook` with no signature | `400 Missing stripe-signature` |
| `GET /api/cron/release-payments` without Bearer | `401` (when `CRON_SECRET` set) |
| Client payment APIs while logged out | `401` |
| Pilot cannot `POST` escrow Checkout | no POST on pilot payment route |

## Happy path — escrow

1. Client posts job → admin approves → pilot bids → client accepts.
2. Open the **booking detail** → Payment summary → **Pay now** (or Billing → Pay now) → Stripe Checkout (job + 6%).
3. Return lands on the booking with `?payment=success`; UI polls until status shows **In escrow** (`held`).
4. Pilot delivers → client **Approves** → Transfer to pilot Connect; status `succeeded` / Paid out.

## Dispute path (platform dispute, not card chargeback)

1. Complete steps 1–3 above so funds are `held`.
2. Client or pilot opens **Open Dispute** on the booking.
3. Confirm payment becomes `held_dispute` (auto-release paused).
4. Wait out / skip the 3-day agreement window as admin; run squadron vote if needed.
5. Super Admin **Resolve**:
   - **Full refund** → Stripe refunds **job amount only** (6% service fee kept).
   - **Full payout** → Transfer pilot net; no client refund.
   - **Partial / custom** → refund client share + Transfer pilot share.
6. Check Stripe Dashboard → Payments / Refunds / Transfers, and app Billing / Earnings.

## Change order

1. Escrow `held` → pilot proposes higher amount (≤ +20%).
2. Client **Accept** → second Checkout for delta + 6%.
3. Webhook → change order `charged`; pilot delta Transfer when Connect complete.

## Day 7 / 12 reminders + day 14 auto-release

- Reminders + release run via Vercel cron → `/api/cron/release-payments`.
- Manual: `Authorization: Bearer <CRON_SECRET>`.
- Dispute open → release skipped.

## Card chargeback (Stripe Dispute)

1. In Stripe test mode, open a dispute on the escrow charge (Dashboard or `stripe trigger charge.dispute.created` with care — prefer Dashboard on a real test charge).
2. App should set payment `held_dispute` and notify parties.
3. Close dispute as won → hold can resume; lost → payment `refunded`.

Webhook events required: `checkout.session.completed`, `account.updated`, `charge.dispute.created`, `charge.dispute.closed`.

## Invoice PDF

Client → Billing → **PDF** on a payment row → downloads receipt.

## Still pending (not code blockers for UAT)

| Item | Owner |
| --- | --- |
| Live Stripe keys after banking | RAS |
| Counsel sign-off on `/terms` | RAS / counsel |
| Shop product artwork | RAS |
| End-to-end UAT sign-off | RAS + build |
