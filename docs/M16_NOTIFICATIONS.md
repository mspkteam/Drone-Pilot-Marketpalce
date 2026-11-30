# M16 — Notifications / Emails

**Status:** Ready for Review  
**Depends on:** M02 (Auth)

---

## Purpose

Transactional **in-app notifications** plus branded **HTML email** on key marketplace and payment events. Dev logs to the server console when SMTP is unset; production uses Hostinger SMTP (`SMTP_HOST` / `SMTP_USER` / `SMTP_PASSWORD`).

---

## Notification model

| Field | Notes |
|-------|--------|
| userId | Recipient |
| type | e.g. `job_approved`, `bid_received` |
| channel | `in_app` (default) |
| title, body | Display copy |
| payload | JSON metadata (jobId, bookingId, etc.) |
| readAt | null = unread |

---

## Events wired

| Event | Recipient | Email |
|-------|-----------|-------|
| Register | New user (welcome) | Yes |
| Job submitted | Client + staff | Yes (critical) |
| Job approved / rejected | Client | Yes (critical) |
| New bid | Client | Preference-gated |
| Bid accepted | Pilot | Yes (critical) |
| Booking confirmed / started / cancelled | Other party | Preference-gated |
| Booking completed | Client + pilot | Yes (critical) |
| Review submitted | Review target | Preference-gated |
| Dispute updates | Parties | Yes (critical) |
| Squadron vote open/close | Parties + A-4+ voters + staff | Yes (critical) |
| Wing / verification | Pilot / staff | Yes (critical) |
| Support chat | Staff / requester | Yes (critical) |
| Membership / Fast Forward / Instructor paid | Pilot | Yes (force) |
| Escrow fund / release / change order | Client + pilot | Yes (force) |
| Payment failed | Payer | Yes (force) |
| Connect payouts enabled | Pilot | Yes (force) |
| Background check paid | Pilot | Yes (force) |
| Uniform order place / pay / status | Pilot | Yes (force) |

Emails use `src/lib/notifications/email-templates.ts` (dark aviation HTML + plain text + dashboard CTA).

---

## UI & API

| Route | Description |
|-------|-------------|
| Header bell (all dashboards) | Unread count + dropdown list |
| `GET /api/notifications` | List + unread count |
| `POST /api/notifications` | Mark all read |
| `POST /api/notifications/[id]/read` | Mark one read |

---

## Email

- **Template:** branded HTML via `renderRasEmailHtml` + plain-text fallback.
- **Dev:** logs `[email] …` when SMTP is unset.
- **Production:** Hostinger SMTP env vars (see `smtp-config.ts`).

---

## Test

1. Register a new account → welcome notification + console email.
2. Submit / approve a job → client notifications.
3. Submit bid as pilot → client notified.
4. Complete booking flow → status notifications.
5. Check bell icon in dashboard header.

---

## Out of scope

- Resend / SendGrid integration
- Push notifications
- User email preference toggles (settings placeholder only)
