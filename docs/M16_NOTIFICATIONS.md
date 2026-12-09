# M16 — Notifications / Emails

**Status:** Ready for Review  
**Depends on:** M02 (Auth)

---

## Purpose

Transactional **in-app notifications** plus branded **HTML email templates** for marketplace, payments, auth, waitlist, and contact.

---

## Email template catalog

Shared dark-aviation shell: `src/lib/notifications/email-templates.ts`  
Catalog export: `EMAIL_TEMPLATE_CATALOG`

| Template id | Channel | Notes |
|-------------|---------|--------|
| `welcome` | In-app + email | Account ready after verify |
| `job_submitted` / `job_approved` / `job_rejected` | In-app + email | Job lifecycle |
| `bid_received` / `bid_accepted` / `bid_rejected` | In-app + email | Offers |
| `booking_status` / `booking_completed` | In-app + email | Booking lifecycle |
| `review_received` | In-app + email | Ratings |
| `message_received` | In-app + email | Client↔pilot messages |
| `dispute_update` / `squadron_vote` | In-app + email (force) | Disputes |
| `verification_*` / `wing_*` | In-app + email | Docs & wings |
| `support_chat` | In-app + email | Support |
| `instructor_invite` | In-app + email | Student invites |
| `payment_update` | In-app + email (force) | Membership, escrow, shop, BG, Connect, failures |
| `email_verify` | Email only | Confirm address |
| `password_reset` | Email only | Reset link |
| `waitlist_confirm` | Email only | Waitlist signup |
| `contact_inbox` | Email only | Contact form → support |
| `invoice_receipt` | Email only (download link) | Job escrow + Uniform Shop invoices |

---

## Events wired

| Event | Recipient | Email |
|-------|-----------|-------|
| Register / verify | New user | Verify + welcome |
| Job submitted | Client + staff | Yes (critical / force staff) |
| Job approved / rejected | Client | Yes (critical) |
| New bid | Client | Preference-gated |
| Bid accepted | Pilot | Yes (critical) |
| Bid rejected (other applicants) | Pilot | Preference-gated |
| Pilot onboarding submitted | Staff | Force |
| Verification docs submitted | Staff | Force |
| Booking status / completed | Parties | Status gated / completed critical |
| Review submitted | Target | Preference-gated |
| Dispute / squadron | Parties + voters + staff | Force |
| Wing / verification review | Pilot / staff | Critical |
| Support chat | Staff / requester | Critical |
| Membership / FF / Instructor paid | Pilot | `payment_update` force |
| Escrow fund / release / change order | Client + pilot | `payment_update` force + **invoice download link** to client |
| Payment failed | Payer | `payment_update` force |
| Connect payouts enabled | Pilot | `payment_update` force |
| Background check paid | Pilot | `payment_update` force |
| Uniform order place / pay / status | Pilot | `payment_update` force + **invoice link** on pay; **shipped/delivered/cancelled awaited** |
| Uniform order cancel (paid) | Pilot | Stripe refund + `payment_update` refund email |
| Management org appointment (Moderator/Admin) | Pilot → officer | Force email + in-app |
| Password reset | User | Branded template |
| Waitlist | Subscriber | Branded template |
| Contact form | Support inbox | Branded template |

---

## UI & API

| Route | Description |
|-------|-------------|
| Header bell (all dashboards) | Unread count + dropdown list |
| `GET /api/notifications` | List + unread count + `dashboardMode` / `hasPilotProfile` for link routing |
| `POST /api/notifications` | Mark all read |
| `POST /api/notifications/[id]/read` | Mark one read |

Officer accounts with a PilotProfile resolve pilot-scoped deep links (shop orders, jobs, messages) correctly. Clicking a pilot link while in Management mode switches to Pilot mode first so middleware does not bounce the navigation.

---

## Email delivery

- **Template shell:** `renderRasEmailHtml` / `renderRasEmailText` (all transactional mail, including invoices)
- **Invoice emails:** branded `invoice_receipt` with a signed-in download CTA (no PDF attachment)
- **Dev:** logs `[email] …` when SMTP is unset
- **Production:** `SMTP_HOST` / `SMTP_USER` / `SMTP_PASSWORD` (or `SMTP_URL`) + `EMAIL_FROM`
- **Idempotency:** Checkout success emails are claimed once per `session.id` (`fulfill:{sessionId}`); payment-failure emails once per payment/session key. Webhook + client confirm-checkout share the same fulfillment path without double-sending.

---

## Out of scope

- Admin editable template CMS (M272)
- Push notifications
