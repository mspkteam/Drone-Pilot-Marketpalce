# QA guide — test the whole payment scenario (Stripe test mode)

**App:** https://drone-pilot-marketpalce.vercel.app  
**Stripe Dashboard:** use **Test mode** (orange toggle ON). Do **not** use Payments → Analytics — that report is **live-only** and will show “No payments matching this selection” for test charges.

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Client | `client@dronepilot.local` | `Demo123!` |
| Pilot | `pilot@dronepilot.local` | `Demo123!` |
| Admin | `admin@dronepilot.local` | `Demo123!` |

**Test cards**

| Purpose | Number | Exp / CVC |
| --- | --- | --- |
| Normal success | `4242 4242 4242 4242` | any future / any 3 digits |
| Card chargeback (async dispute) | `4061 2199 4639 3810` | any future / any 3 digits |
| Card chargeback (during pay) | `4000 0000 0000 0259` | any future / any 3 digits |

ZIP / name: any (e.g. `10001`, `Demo Client`). Country: United States.

## Verified UAT examples (already run)

Open these in Stripe **Test mode** to see what a completed chargeback path looks like:

- Payment (succeeded, then disputed): https://dashboard.stripe.com/test/payments/pi_3UiAx1PgQAqk2Gg417YWAdlT  
- Dispute (fraudulent → **lost**): https://dashboard.stripe.com/test/disputes/du_1UiAxMPgQAqk2Gg4dheusjbn  
- Related app booking: https://drone-pilot-marketpalce.vercel.app/dashboard/client/bookings/cmx5zr7qt0002qou9kidi20b4  

Payments list (all test charges): https://dashboard.stripe.com/test/payments  
Disputes list: https://dashboard.stripe.com/test/disputes  

---

## Full payment scenario checklist (QA)

Work through each path on a **small** amount (e.g. $25–$50) so Stripe stays tidy.

### 1. Happy path — escrow → payout

1. Client posts a job → Admin approves → Pilot bids → Client accepts → booking created.  
2. Client opens booking → **Pay now** → confirm password (or authenticator code if 2FA is on) → Checkout with `4242…` (job amount + **6%** fee).  
3. Booking payment shows **In escrow** (`held`). Confirm PI in Stripe Payments.  
4. Pilot: start work → submit delivery.  
5. Client: **Approve** delivery (or Admin completes). Payment stays **`held`** (not auto-paid).  
6. Pilot → **Payouts** → **Request payout** for that job (Connect must be complete for admin to transfer).  
7. Admin → Commissions → **Run payouts** (select the requested row) → Transfer; payment → **Paid out** / `succeeded`.

**Pass when:** Stripe shows PaymentIntent succeeded + Transfer; client Billing and pilot Earnings match.

### 2. Incomplete Connect hold

1. Fund escrow (`held`) as above.  
2. Ensure pilot Connect is incomplete / pending (or note existing hold behavior).  
3. Complete/approve booking so release is attempted.  
4. **Pass when:** payment stays `held` with note that payout account is incomplete; no Transfer until Connect is complete.

### 3. Platform dispute (in-app, not card chargeback)

1. Fund escrow → `held`.  
2. Client or pilot: **Open Dispute** (reason ≥ 10 characters).  
3. Payment → `held_dispute` (day-14 / admin Run Payouts skips it).  
4. Admin: review → **Resolve**:  
   - **Full refund** → Stripe refunds **job amount only** (6% fee kept).  
   - **Full payout** → Transfer pilot net.  
   - **Partial / custom** → refund client share + Transfer pilot share.  

**Pass when:** Stripe Refunds/Transfers match resolution; app Billing updated.

### 4. Change order (+≤20%, +6% on delta)

1. Escrow `held`, booking in progress.  
2. Pilot proposes higher amount (≤ +20%).  
3. Client **Accept** → password / authenticator step-up → second Checkout for **delta + 6%**.  
4. Pay with `4242…`.  

**Pass when:** change order `charged`; ledger/gross updated; pilot delta Transfer when Connect complete.

### 5. Invoice PDF

1. Client → **Billing** → open a succeeded/held payment → **PDF**.  
2. **Pass when:** PDF downloads (receipt with amount/currency).

### 6. Card chargeback (Stripe dispute)

**Preferred QA method — dispute test card**

1. Client **Pay now** with card `4061 2199 4639 3810` (not `4242`).  
2. Wait ~30–60s. Stripe creates a **fraudulent** dispute (async).  
3. Check https://dashboard.stripe.com/test/disputes — new dispute `needs_response`.  
4. App payment should become `held_dispute` (payout paused).  
   - If webhook is slow: confirm Developers → Webhooks includes `charge.dispute.created` / `charge.dispute.closed` on  
     `https://drone-pilot-marketpalce.vercel.app/api/stripe/webhook`.  
5. Close dispute in Stripe: submit evidence text `losing_evidence` (lose) or `winning_evidence` (win).  
6. **Pass when:**  
   - lost → app payment `refunded`  
   - won → app payment back to `held`

Reference (already verified):  
https://dashboard.stripe.com/test/payments/pi_3UiAx1PgQAqk2Gg417YWAdlT  
https://dashboard.stripe.com/test/disputes/du_1UiAxMPgQAqk2Gg4dheusjbn  

### 7. Day 7 / 12 reminders + day 14 auto-approve (no auto-payout)

Do **not** change production timers to minutes. Cron: `/api/cron/release-payments` (needs `CRON_SECRET` on Vercel; daily ~07:00 UTC).

**Funds are never transferred automatically.** Day 14 only auto-approves delivery; pilot must **Request payout**, then admin **Run payouts**.

**Manual / eng-assisted UAT:** backdate `BookingDelivery.submittedAt` then hit cron (or eng runs `processEscrowApprovalReminders` / `processDueEscrowReleases`):

| Age | Expect |
| --- | --- |
| 7 days | Client “approve delivery” reminder; `escrowReminder7SentAt` set |
| 12 days | Final reminder; `escrowReminder12SentAt` set |
| Re-run | No duplicate reminders |
| 14 days | Delivery auto-approved + booking completed; payment stays **`held`** |
| After day 14 | Pilot requests → admin Run payouts → Transfer → `succeeded` |
| Any `held_dispute` | Skipped |

Smoke cron (eng):  
`curl -H "Authorization: Bearer $CRON_SECRET" https://drone-pilot-marketpalce.vercel.app/api/cron/release-payments` → `200`.

---

## Security smoke (optional)

```bash
npm run security:check
```

| Call | Expect |
| --- | --- |
| `POST /api/stripe/webhook` unsigned | `400` |
| `GET /api/cron/release-payments` no Bearer | `401` (secret set) |
| Client payment APIs logged out | `401` |
| `POST …/payment` without password/TOTP | `401` `step_up_required` |
| Client/Pilot settings → enable authenticator | Login asks for TOTP; Pay now asks for TOTP |

---

## Where QA looks in Stripe (Test mode)

| Goal | Go here |
| --- | --- |
| See charges | **Payments** → https://dashboard.stripe.com/test/payments |
| See chargebacks | **Disputes** → https://dashboard.stripe.com/test/disputes |
| Webhook delivery | **Developers** → Webhooks → endpoint for production app |
| Avoid | **Payments → Analytics / Acceptance** (live data only) |

Webhook should include at least: `checkout.session.completed`, `account.updated`, `charge.dispute.created`, `charge.dispute.closed`.

---

## Still pending (not blockers for test-mode UAT)

| Item | Owner |
| --- | --- |
| Live Stripe keys after banking | RAS |
| Counsel sign-off on `/terms` | RAS / counsel |
| Shop product artwork | RAS |
| Formal UAT sign-off | RAS + QA |
