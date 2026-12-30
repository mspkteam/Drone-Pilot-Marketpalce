# Changelog

All notable project changes are documented here. Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

---

## [0.28.90] — 2026-12-30

### Fixed

- **Booking status actions:** Pending bookings show **Confirm booking** again, and confirmed bookings show **Start work**. Checkout still funds escrow; it no longer hides those status buttons.

## [0.28.89] — 2026-12-29

### Fixed

- **Deliverables:** The external link field is removed. Pilots upload files on Remote Air Service only.
- **Messaging:** Checkout is required before a booking can be confirmed or started. After the client funds escrow, the message thread opens so the pilot can contact the client.
- **Create a project dates:** Deadline and completion dates are required, stay in MM/DD/YYYY, and cannot be set more than 21 days out. Proposal delivery dates use the same window.

## [0.28.88] — 2026-12-29

### Fixed

- **Deliverables:** Pilots upload files on Remote Air Service. External deliverable links are no longer accepted or opened.
- **Messaging:** After a pilot is hired and the client checks out, a message thread opens so the pilot can contact the client.
- **Create a project dates:** Deadline and completion dates display as MM/DD/YYYY and cannot be set more than 21 days out.

## [0.28.87] — 2026-12-24

### Fixed

- **Support attachments:** Each support message can include up to **10** files. The attach line now says up to 10.

## [0.28.86] — 2026-12-24

### Fixed

- **Support attachments:** Talk to Support now accepts files up to **10 MB**. Uploads are sent in chunks so production hosts are not blocked by the ~4.5 MB request limit. The attach line now says 10 MB.
- **Support widget:** The edge Close button no longer sits on top of **Start Support Chat**. Close and minimize stay in the chat header.

## [0.28.85] — 2026-12-23

### Added

- **Terms §14:** Refund Policy is split into 14.1–14.6 (mission refunds, membership refunds, chargebacks, fraudulent disputes, goodwill credits, consumer law) on `/terms` and the post-project / proposal Terms modals.
- **Chargeback evidence log:** Account creation requires an unchecked Terms checkbox. The platform permanently records acceptance time, Terms version, and IP; membership purchase/activation/upgrade/cancel/renewal; certificate issuance and PDF distribution; and login / membership activity. Staff can review the log on the member profile.
- **Existing accounts:** Pilots and clients who have not accepted the current Terms version must check the box before using the dashboard.

### Fixed

- **Waitlist sheet sync:** A failed Make/Sheets webhook is retried once so a new signup is less likely to miss the sheet.
- **Register Terms checkbox:** The acceptance box is no longer stretched by full-width field styles.

## [0.28.84] — 2026-12-21

### Fixed

- **Support tickets:** Clicking an open ticket on Support opens that conversation on the page, with every earlier message and support reply. The notification overlay no longer blocks ticket clicks.

## [0.28.83] — 2026-12-21

### Fixed

- **Support tickets:** Bell **View** opens the referenced conversation, including when the chat widget is still loading. Clicking a ticket on Support keeps that thread instead of flashing the reply and then a new-ticket form.

## [0.28.82] — 2026-12-21

### Fixed

- **Verification uploads:** Pilot files are sent in chunks so production can accept the full **10 MB** limit. A single request body above about 4.5 MB is rejected by the host.

## [0.28.81] — 2026-12-21

### Fixed

- **Support tickets:** Admin replies now leave the ticket **pending** (open for follow-up) instead of treating the thread as finished. Tickets are not auto-closed after 5 minutes; leftover inactivity-close API calls no longer close the chat.
- **Pilot settings:** Page heading is **General Profile Settings**.
- **Verification copy:** Required-document notice no longer ties uploads to A-4+. EASA path labels aircraft registration as **EASA Aircraft Registration**. Verification uploads accept files up to **10 MB**.

## [0.28.80] — 2026-12-21

### Fixed

- **Digital Wings typo:** Admin wing-assign notifications said “Digita Wings”; activity feed now reads **Digital Wings**.
- **Support replies:** Bell “View” opens the referenced ticket instead of the pilot dashboard. Clicking a ticket keeps that thread (including support replies) instead of jumping to a new-ticket form. Tickets are no longer auto-closed after 5 minutes of requester silence.

## [0.28.79] — 2026-12-17

### Fixed

- **A-1 Student bidding:** Fast Forward shows “3 proposals / month” but A-1 was hard-blocked from bidding. A-1 can now bid when jobs are visible, capped at **3 proposals per calendar month** (A-2: 10, A-3: 30, A-4+: unlimited). Seed updates `canApply` on deploy.

## [0.28.78] — 2026-12-16

### Fixed

- **Account deletion:** Admin and member (pilot/client) delete soft-deactivates into a grace window, then cron permanently purges. Admin fleet no longer hard-wipes marketplace members by default. Test instant delete works on Production when `ALLOW_TEST_INSTANT_DELETE=true` so the same email can re-register while QA testing.

### Added

- **Configurable reactivation window:** Admin Configuration → Account deletion grace (days, default 30, adjustable for production). Grace progress shown as a percentage on deactivated personnel. Client settings gain the same deactivate flow as pilots. Purge / release-payments / job-unlock crons verified.

## [0.28.77] — 2026-12-15

### Fixed

- **Auth waitlist / home links:** Login and register “Join the waitlist” and auth “Back to home” / logo point to `https://www.remoteairservice.com/` (marketing waitlist host), not the Vercel app URL.

## [0.28.76] — 2026-12-15

### Fixed

- **Captain public profiles:** Active A-6+ Captains Club members are publicly viewable at `/pilots/[id]` even when `isPublic` was never toggled (was causing 404 from Captains Club “View Profile”). Club listing also backfills `isPublic` for those members.

## [0.28.75] — 2026-12-15

### Fixed

- **Captain's Club directory:** Lists active A-6+ captains (including named demo accounts). Deleted, deactivated, and suspended users are excluded. Seed/QA fixture emails stay hidden.

### Added

- **Captain's Club filters:** Region, specialty, grade, search, sort, result count, and clear filters on the directory.

## [0.28.74] — 2026-12-15

### Added

- **Founding Pilot badge:** Admin can assign `isFoundingPilot` on a pilot (personnel edit / member profile). Public profile shows the eagle Founding Pilot mark when set.

## [0.28.73] — 2026-12-15

### Added

- **Admin-editable Uniform Shop shipping:** Flat rate stored in platform configuration (Fees & Commission); checkout and pilot shop use the live value.
- **Cloudflare R2 storage:** Prefer R2 for public/private uploads when `R2_*` env is set; Vercel Blob remains fallback. See `docs/PRODUCTION_LAUNCH_CHECKLIST.md`.
- **Stripe live readiness:** Admin Configuration shows LIVE vs TEST mode; Production checklist for live keys/webhooks; warn when Production still uses `sk_test_`.
- **T&Cs scroll-to-accept:** Job post and proposal modals require scrolling to the bottom before acknowledgment; stronger off-platform / monitored-messaging warning.
- **Sample invoice:** `docs/samples/remote-air-service-sample-invoice.pdf` (regenerate via `npx tsx scripts/generate-sample-invoice.ts`).

### Fixed

- **Captain's Club directory:** Active approved A-6–A-10 members now appear even when `isPublic` was never toggled; promoting/upgrading to Captain auto-publishes the profile. Seed/QA emails remain hidden.

## [0.28.71] — 2026-12-14

### Added

- **Revision reference uploads:** Clients can attach PDFs/images (and other delivery file types) when sending a revision brief; pilots see them as revision reference files.
- **Pilot delivery package:** Submissions require summary, equipment, and coverage details (structured package brief) alongside files/links.

### Fixed

- **Field errors only on fields:** Job post wizard validation errors sit on the related fields; API errors stay near footer actions (no duplicate top banner).
- **Pilot mission notifications:** Bid acceptance and client confirmation notify the pilot with email; staff-started missions notify the pilot as well.
- **Site branding:** Home and waitlist metadata say **Remote Air Service** (not Drone Pilot Marketplace).

## [0.28.70] — 2026-12-11

### Added

- **Delivery revision brief:** Client revision requests collect reasons, priority, what to change, and acceptance criteria — composed into a structured pilot brief (not a blank notes box).
- **Invoice PDF branding:** Shared header with marketing logo and default legal name **Remote Air Service** on job and Uniform Shop invoices (env overrides no longer keep “Drone Pilot Platform”; blank/Null tax IDs are omitted).

### Fixed

- **Inline field errors:** Auth (login/register/forgot/reset), delivery actions, and profile save errors show under the related control / actions instead of a page-top banner.
- **Admin job received:** job submit awaits staff in-app + email alerts (“New job received”), deep-links to Job Approval, and includes the client label.

## [0.28.69] — 2026-12-10

### Added

- **Uniform Shop product draft / delete:** Save draft (hidden from pilot catalog), Publish, and Delete in the product editor. Delete hard-removes unused products; products with order history are soft-hidden as drafts.

### Fixed

- **Uniform Shop paid email:** order-paid pilot mail (confirmation + invoice) is awaited instead of `notifyAsync`, so SMTP completes on Vercel. Admin marking an order paid also sends the same mail.
- **Personnel Role:** clients always show as **Client** (removed “Enterprise Client” when a company name is set).
- **Membership promo UX:** Apply on Membership shows live savings (e.g. MEMBER15 → $84.99) before checkout; Playwright E2E covers validate + enroll.

## [0.28.68] — 2026-12-10

### Added

- **Discount codes at checkout:** admin promos apply to membership / Fast Forward, instructor add-on, and Uniform Shop (validate API + redemption on paid / demo enroll). Admin form gains start/end dates and optional shop product targeting.
- **Phone country codes:** shared `PhoneInput` with dial code + national digit limits on client profile/onboarding, contact form, admin client edit, and Uniform Shop shipping.

### Fixed

- Discount Codes were admin-only CRUD with no purchase apply path — checkout/order flows now honor scoped codes.
- **Admin Discount Codes layout:** simplified to Regions-style hero + single directory/form panel; Add Code form uses segmented type control, selectable scope tiles, and visible dark-theme date pickers.
- **Phone input:** one combined field (compact `US +1` dial select + number), matching common checkout UX.

## [0.28.67] — 2026-12-10

### Changed

- **Client profile — Preferred contact:** option label `Messages` → `Text` (legacy stored `Messages` still maps correctly).
- **Client profile — Budget range:** free-text replaced with fixed dropdown tiers (`$100–$1,000` … `$10,000+`).
- **Client profile — Approval contact:** label → **Authorized Representative Name**.
- **Register (mobile-friendly):** password rules shown in gold helper text; client-side strength check before submit (API still requires 10+ chars with upper/lower/number/special).

### Added

- **Admin Discount Codes:** left-nav section + CRUD for promo codes scoped to membership, Fast Forward, instructor add-on, Uniform Shop, or all (checkout apply wiring next).

## [0.28.66] — 2026-12-09

### Fixed

- **Uniform Shop fulfillment emails:** shipped / delivered / cancelled notices are awaited (so SMTP completes on Vercel) with clear branded copy and a View order CTA.

### Added

- **Cancel + refund:** cancelling a paid Uniform Shop order attempts a Stripe refund (idempotent), sets payment to `refunded`, restores stock, and emails the pilot with refund details. Unpaid cancels note that no charge was taken.

## [0.28.65] — 2026-12-09

### Fixed

- **Invoice “View order” deep links:** officers in Management mode are auto-switched into Pilot mode when opening `/dashboard/pilot/*` (email CTAs land on Pilot Orders instead of bouncing to Management).
- **Payment confirmation:** embedded checkout keeps a “Payment done” confirmation visible for ~8 seconds (and return banners no longer vanish on remount).
- **Moderator permissions:** admin layout is always dynamic; saving permissions revalidates the admin shell so limited access is reflected after refresh.

## [0.28.64] — 2026-12-08

### Changed

- **Invoice emails:** send a direct **View order** / payments link in the branded RAS template instead of attaching the PDF.

### Added

- **Management promotion notices:** appointing a Moderator/Admin org role sends in-app + forced email telling the pilot they have Management access.

## [0.28.63] — 2026-12-08

### Added

- **Invoice emails:** paid Uniform Shop orders and funded job escrow send a branded RAS `invoice_receipt` email with a download link (same dark-aviation shell as all other transactional mail).
- **Bid accepted / rejected notifications:** accepting an offer emails the winning pilot and notifies declined applicants (`bid_rejected`).
- **Admin queue alerts:** staff are notified when a pilot submits onboarding for approval or verification documents for review.

### Changed

- Notification types include `bid_rejected`.

## [0.28.62] — 2026-12-08

### Fixed

- **Notification deep links for officers:** pilot-scoped notices (Uniform Shop orders, jobs, messages, etc.) resolve to pilot paths when the officer has a PilotProfile; the bell switches Pilot/Management mode before navigating so links are not bounced.

### Added

- **Uniform Shop invoices:** paid orders download a branded PDF receipt (`SHOP-INV-…`) from pilot order detail and admin shop orders (`GET …/shop/orders/[id]/invoice`).

## [0.28.61] — 2026-12-08

### Fixed

- **Officer Pilot mode:** almost all `/dashboard/pilot/*` pages required `role === "pilot"`, so officers who switched to Pilot were bounced to login on Marketplace, Settings, etc. Pages now use the shared Pilot-mode gate (same session).
- **Edit Profile control:** smaller, left-aligned sticky CTA so it no longer collides with the support edge tab.

### Changed

- **Admin org appointments:** clearer step labels, required Group, access preview (Admin/Moderator/none), A-4+ voting note for Squadron Commander, and advanced unit-label override collapsed by default.

## [0.28.60] — 2026-12-08

### Fixed

- **Role switcher reliability:** Pilot ↔ Management switches without signing out (cookie + full dashboard remount). Optimistic toggle, sessionStorage keep-alive so the control does not flash away, abort-safe fetch, and clear error if a switch fails.

## [0.28.59] — 2026-12-07

### Added

- **Role switcher:** officers with a PilotProfile can toggle Pilot ↔ Management dashboards (cookie + auth gates). Appointments still elevate login role; marketplace pilot access returns via Pilot mode.
- **Sticky Edit Profile** on the pilot dashboard (settings when onboarded, profile completion otherwise).
- **North America org tree:** `OrgGroup` / `OrgSquadron` / `OrgFlight` models + Media Kit seed (5 / 64 / 320). Admin org-role assigner picks Group → Squadron → Flight.
- **Demo purge helper:** `scripts/purge-demo-grade-users.ts` (dry-run by default) for pre-submission QA account cleanup.

### Changed

- Pilot license fields become permanent after onboarding (admin can still edit).
- Squadron vote eligibility: appointed Squadron Commander **and** grade A-4+.

## [0.28.58] — 2026-12-04

### Fixed

- **Dispute resolve payouts:** resolving a dispute no longer Stripe-transfers the pilot share. Client refund still runs; pilot share stays **held** earnings so Request payout → admin Run Payouts remains the only release path.

## [0.28.57] — 2026-12-04

### Fixed

- **Stripe webhooks:** enabled PaymentIntent, async Checkout, and dispute events on the live endpoint (was Checkout + account only). Saved-card escrow safety net and chargebacks need those events.

### Added

- **Payment systems tests:** card-only policy, saved-card SetupIntent/UI/API, Fees & Commission manage-rule validation, escrow math, and payout gates. Live Stripe TEST smoke for SetupIntent + card-only PaymentIntent.

## [0.28.56] — 2026-12-04

### Fixed

- **Escrow hold safety:** commission ledger writes no longer abort finalize after funds are claimed held (avoids missed payee notify on webhook retry). Backfill never downgrades collected commission rows.

## [0.28.55] — 2026-12-04

### Fixed

- **Commissions ledger:** creates/backfills Commission rows when escrow is held so the admin Commissions tab is not empty after payment.
- **Run Payouts:** admin can select and release held completed escrow without waiting for a pilot request (Connect still required). Resolved disputes no longer block eligibility.
- **Fees & Commission settings:** manage-rule values (e.g. `2.9% + $0.3`) save as free text; grade rates labeled as reference-only vs live default/custom rates.
- **Pilot earnings:** clearer **Request payout** CTA to `/dashboard/pilot/payouts`.

## [0.28.54] — 2026-12-04

### Fixed

- **Platform payments (card-only):** shared `card-only` params for Checkout, SetupIntent, and saved-card PaymentIntents. Stops Stripe `return_url` errors when Dashboard has redirect methods enabled. 3DS confirm also passes `return_url`. Link and adaptive pricing stay off.

## [0.28.53] — 2026-12-04

### Fixed

- **Admin mission review layout:** Mission Brief fields use content-sized columns (no empty canyon on wide screens). Status sits with the review eyebrow. Approve/Reject stay grouped with the decide copy instead of stretching to opposite edges.

## [0.28.52] — 2026-12-04

### Changed

- **Admin Support Chat:** compact fitted layout — shorter header, denser list/thread chrome, inbox fills the viewport so the page no longer sprawls.

## [0.28.51] — 2026-12-04

### Changed

- **Service region default:** pilot and client profile forms pre-select the marketplace region from country (e.g. Canada / United States → North America). Changing country updates the suggestion; users can still override.

## [0.28.50] — 2026-12-04

### Changed

- **Admin edit pilot profile:** license country, location country, US/Canada region, profile status, and service radius use prepared dropdowns so admins cannot mistype those values.
- **Pilot & client profile completion:** country, state/province, and service radius use prepared dropdowns. **Service region** is a single select (not multi-chip) and sits with the location fields. Same pattern on pilot settings.

### Fixed

- **Request Wings:** fields that do not apply to the selected wing type are disabled (not only faded), so uploads and inputs cannot be used for the wrong wing.

## [0.28.49] — 2026-12-03

### Fixed

- Dashboard copy and the button under it now keep a 1rem gap on client, pilot, and admin pages. Help and status lines only had a top margin, so controls sat against the text.

## [0.28.48] — 2026-12-03

### Fixed

- Paying a booking shows the saved card (VISA •••• 4242, expiry) with **Pay with this card**. A second copy of the same card is no longer stored after payment.

## [0.28.47] — 2026-12-03

### Fixed

- **Add payment method** and **Pay now** now ask for a card in USD. The form was offering bank and redirect methods, and Pay now stopped on a Stripe Link code sent to the client email.

## [0.28.46] — 2026-12-03

### Added

- **Add payment method:** clients save a card on the billing page (and on an unpaid booking) with an in-page Stripe form. The card is stored on their Stripe customer as soon as they submit it.

## [0.28.45] — 2026-12-03

### Fixed

- **Client billing page:** a Stripe card-lookup failure no longer hides Add card or marks card payments as disabled. Invoice PDF is only offered once a payment has actually been received.

## [0.28.44] — 2026-12-03

### Fixed

- **Booking actions:** gold buttons on the booking page were forced into a faint notice style, so Open dispute, Submit review, delivery, and status actions looked disabled. Enabled actions use the shared gold button; a control stays dim only while it is actually disabled (for example Submit review before a star is chosen).
- **Saved cards:** if Checkout finished but the card was never attached, loading payment methods now pulls it from the completed Checkout session.

## [0.28.43] — 2026-12-03

### Fixed

- **Save card / start payment:** Checkout no longer sends the removed `payment_method_types` parameter, which Stripe rejected as “Could not start payment.”
- **Pilot settings:** name, city, state, and country are editable text fields; email, role, status, and member since are locked account details.

## [0.28.42] — 2026-12-03

### Fixed

- **Pilot payouts Stripe status:** incomplete / never-started Connect accounts no longer show as Restricted; orphaned status without an account resets to Not started.
- **Payouts buttons:** use shared `ras-btn-primary` / `ras-btn-outline` / `ras-btn-danger` for platform consistency.
- **Client saved cards:** setup/pay Checkout now persists the card onto the user’s Stripe customer; list heals mismatched customer IDs so Billing/booking no longer show “No cards on file” when a card exists.
- **Client billing buttons:** use shared `ras-btn-primary` / `ras-btn-outline`.

## [0.28.41] — 2026-12-03

### Added

- **Client booking payment:** Pay now after completion (or whenever escrow is unpaid); checkout saves the card; saved cards can charge escrow from the booking page; Add/Save card returns to the booking.

### Fixed

- **Escrow payment row:** client GET `/payment` ensures a pending Stripe payment exists so the Pay now CTA appears.

## [0.28.40] — 2026-12-03

### Fixed

- **Pilot settings:** personal information (name, location) is editable; public-profile toggle no longer clears display name on partial PATCH.

## [0.28.39] — 2026-12-03

### Changed

- **Roles ≠ grades:** Personnel Role is Pilot / Instructor / org officer / Client; Grade (A-1–A-10) is a separate column for marketplace pilots only.
- **Platform officers:** Moderator/Admin org appointments are staff-only in admin (org roles, no marketplace pilot blocks), use the admin dashboard only, and are pulled off the public pilot listing.

## [0.28.38] — 2026-12-03

### Fixed

- **Provider roles:** removed fake **Squadron Lead** display label. Instructor add-on now shows as **Instructor**.
- **Organizational appointments:** Super Admin/Admin can assign real RAS roles (Flight/Squadron/Group Commanders, XOs, Staff Officers) on the pilot member profile. Role column prefers the appointment.
- **Squadron voting electorate:** only appointed **Squadron Commanders** (not every A-4+ pilot).

### Changed

- Appointments that require Moderator/Admin access elevate login role while keeping the pilot profile (`requirePilotSession` allows elevated logins that still have a pilot profile).

## [0.28.37] — 2026-12-02

### Changed

- **No automatic escrow payouts.** Transfers only after the pilot requests payout and an admin runs selected payouts. Day-14 cron auto-approves delivery only (funds stay `held`). Admin Run Payouts ignores non-requested rows.

## [0.28.36] — 2026-12-02

### Fixed

- **Invoice PDF:** platform commission amount no longer clips off the page (PDFKit cursor after right-aligned totals); pilot name falls back to email; default legal name **Drone Pilot Platform**.
- **Late escrow funding:** paying after delivery approval no longer auto-transfers — funds stay `held` for Request payout + admin Run Payouts.

## [0.28.35] — 2026-12-02

### Fixed

- **Pilot Request payout empty after completed jobs:** completion no longer auto-transfers when Connect is ready. Escrow stays `held` so pilots can request release; admins still release via Run Payouts (day-14 auto-release unchanged).
- **Transactional email branding:** sharp seal logo (`logo-email.png`) and footer link to `www.remoteairservice.com` (no longer points at the deploy host while showing the marketing domain).

### Changed

- Email templates brand name is **Drone Pilot Platform** (subjects, footer, logo alt, SMTP From display name).

## [0.28.34] — 2026-12-02

### Added

- **Client/pilot authenticator 2FA:** enroll/disable from Account settings (`/api/account/2fa`). Login asks for TOTP when enabled (any role).
- **Pay-now step-up:** escrow Pay now and change-order Accept require password re-entry, or authenticator code when 2FA is on (`requirePaymentStepUp`).

### Changed

- Admin security 2FA UI reuses the shared account panel (admin API path unchanged).

## [0.28.33] — 2026-12-02

### Added

- **Admin TOTP 2FA (M273/M274):** authenticator enroll/disable at `/dashboard/admin/security`, login second step when enabled, platform toggle **Require authenticator 2FA for admin roles** (default off). Secrets encrypted with `AUTH_SECRET`; backup codes supported.
- QA payment runbook refresh in `docs/PAYMENT_DISPUTE_TEST_GUIDE.md` (Stripe test links + full scenario checklist).

### Changed

- Escrow day-14 auto-release counts a payment as released when completion already transferred funds (avoids false `skipped=1`).

---

## [0.28.32] — 2026-12-02

### Added

- Admin Critical action queue now shows live counts for disputes, payout requests, verifications, job approvals, pilot/client applications, and wing requests.
- Pilots can request release of held completed escrow amounts under **Payouts** (`Payment.payoutRequestedAt`); admins are notified.
- Admin **Run Payouts** lets officers select which eligible payouts to release (pilot-requested rows pre-selected).

### Changed

- Escrow release clears payout request markers; selection mode skips the bulk auto-release pass so only chosen payments are touched.

---

## [0.28.31] — 2026-12-02

### Changed (UI)

- Rebuilt Pilot / Client approvals to Job Approval quality: stats cards, searchable panel, counted status tabs, identity rows with avatar/meta/actions.

---

## [0.28.30] — 2026-12-02

### Fixed (UI)

- Pilot / Client approvals: removed heavy uppercase hero chrome; sentence-case titles; underline status filters matching other admin queues.

---

## [0.28.29] — 2026-12-02

### Fixed (security hardening)

- Production middleware **fail-closed**: `/dashboard` returns 503 if `AUTH_SECRET` / `NEXTAUTH_SECRET` is missing (no longer skips session gate).
- Production Blob writes require explicit `BLOB_ACCESS_MODE=public|private` (must match store type); local still defaults to public.
- Security auth-route allowlist includes `/api/health` and job-unlock cron.

---

## [0.28.28] — 2026-12-01

### Fixed

- Admin System Integrity panel shows **live** signals only: database OK/DOWN, real DB latency ms, Stripe/SMTP configured count — removed fake uptime %, faux error %, and theatrical alert copy.

---

## [0.28.27] — 2026-12-01

### Fixed

- Job unlock cron uses a **daily** Hobby-compatible schedule (`30 7 * * *`) with a 26h lookback window (was hourly, which Vercel Hobby rejects).

---

## [0.28.26] — 2026-12-01

### Added

- **M92 Job unlock notifications:** daily cron `/api/cron/job-unlock-notifications` alerts pilots (in-app + email per job prefs) when a grade visibility delay expires for an approved mission.

### Changed

- Refreshed roadmap / BUILD_CONTROL status for Stripe, SMTP, QA, marketplace filters, message attachments, prefs, and uploads that were already live.

---

## [0.28.25] — 2026-12-01

### Changed

- Restyled client review reconsideration requests to match the modern bookings/reviews card shell.

---

## [0.28.24] — 2026-12-01

### Changed (legacy layout modernization)

- Modernized remaining high-priority old shells: client reviews, booking detail, job offers, post-project shell; admin bookings, applications, waitlist; admin clients/pilots queue cards.

---

## [0.28.23] — 2026-12-01

### Changed (client bookings UI)

- Rebuilt `/dashboard/client/bookings` to match modern client dashboard pattern (header, status filter tabs, card list) instead of legacy PageHeader + list-panel.

---

## [0.28.22] — 2026-12-01

### Fixed (dashboard filter alignment)

- Shared filter control heights/tokens (`dashboard-filters.css`); stopped theme from forcing all `*-tab` classes into uppercase pills.
- Aligned marketplace, verification, reviews, messages, support, personnel, CMS, badges, commissions, shop, find-pilots, and disputes filter toolbars.

---

## [0.28.21] — 2026-12-01

### Fixed (restore meaningful icons + layout)

- Restored Lucide dashboard shell nav icons (were incorrectly stripped).
- Restored client stat icons, activity status icons, admin queue icons, pilot verified/CTA icons.
- Fixed activity row flex alignment, card header dividers, and welcome title spacing.

---

## [0.28.20] — 2026-12-01

### Changed (UI quality — sentence-case stats)

- Dashboard stat labels use sentence case (no forced ALL CAPS) across client, pilot, and admin themes.

---

## [0.28.19] — 2026-12-01

### Changed (UI quality — platform restraint)

- Removed decorative corner brackets, hero glows, gold hover glows, and purposeless accent bars across dashboard modules.
- Text-first sidebar nav (no icon-per-item); lean client/pilot/admin home heroes and stats without filler icons.
- Lucide notification bell; Captain’s Club stats without emoji; placeholders and activity feeds cleaned of decorative chrome.

---

## [0.28.18] — 2026-12-01

### Changed (dashboard shell icons)

- Sidebar + topbar icons switched to consistent Lucide strokes (distinct glyphs for support, settings, regions, squadron, background check, pilots/clients, etc.).
- Nav icon sizing/opacity polish for active and hover states.

---

## [0.28.17] — 2026-12-01

### Fixed (duplicate emails, invoice template, admin payouts)

- **Duplicate emails:** Checkout fulfillment claim (`fulfill:{sessionId}`) so webhook + confirm-checkout only notify once; membership/instructor notify only on real success (not 409); payment-failed dedupe across Checkout + PaymentIntent events; escrow/change-order/uniform/BG use conditional updates + notify flags.
- **Invoice PDF:** Branded template with platform legal block (env), Bill To (client legal name / tax / address), stable `INV-{paymentId}` numbers, Stripe reference, line items; skips pending/failed payments.
- **Admin Run Payouts:** Ledger **PENDING / READY TO RELEASE** now means Stripe held + booking completed (not uncollected commission / internal demo rows); legacy internal commissions marked collected; release API returns diagnostics when nothing is eligible.

---

## [0.28.16] — 2026-12-01

### Fixed (pilot post-delivery / payout UX)

- Remove misleading **Complete Job** control while awaiting client review; show **Waiting for client review**.
- Block pilot API status transition to `completed` (client delivery approval only).
- After completion: **View earnings** + **Payout setup** CTAs; payment panel explains auto-release vs held funds (no per-job “request payout”).

---

## [0.28.15] — 2026-11-30

### Fixed / added (admin payments + settings)

- **Run pending payouts:** `/api/admin/payments/release` processes held escrow for completed bookings + due auto-releases (real Connect transfers after commission).
- **Integrations:** settings shows only live providers (Stripe, SMTP Email, Vercel Blob when configured) — removed Twilio/Mapbox/S3/DocuSign placeholders.
- **Security:** live toggles for auto-suspend (5 failed logins / 24h) and Super Admin IP allowlist; Save Changes persists them.

---

## [0.28.14] — 2026-11-30

### Fixed / added (QA launch findings)

- **ESLint:** clear all 11 errors (Link for admin roster CTAs, ref updates in effects, Stripe Connect init via `useEffect`, CertificateCanvas memo, prefer-const on delivery submit).
- **M19 basics:** `robots.ts`, `sitemap.ts`, `metadataBase`/Open Graph, cookie consent banner, optional GA (`NEXT_PUBLIC_GA_MEASUREMENT_ID`).
- **Ops:** `GET /api/health` (DB + Stripe/SMTP configured flags).
- **Marketing:** homepage commission copy matches fixed 15%; public Captain's Club hides seed/demo accounts.
- **Pilot stats:** real on-time rate from completed vs scheduled end; marketplace mock ratings no longer fake 4.9.
- **Docs:** refresh BUILD_CONTROL / DEVELOPMENT_ROADMAP / PLATFORM_MILESTONE / Final QA checklist for live Stripe/bids wiring.

---

## [0.28.13] — 2026-11-30

### Fixed (payouts, delivery submit, bids UI)

- **Payouts:** Disconnect Stripe + Update details; replace dead “Payouts ready” button with status pill; tighter layout.
- **Delivery submit:** Submit for Client Review flushes pending link/notes; clear disabled-state hint; tighter action row.
- **Client bids:** remove Counter bid action.
- **Footer:** copyright year uses current year.
- **Notifications:** delivery submit / revision request force-email the other party.

---

## [0.28.12] — 2026-11-30

### Added (full email template catalog + payment notifications)

- **Per-event templates:** every notification type + auth verify/reset, waitlist, and contact use the branded dark-aviation HTML shell with eyebrow, badge, and CTA.
- **`payment_update` notification type:** membership, instructor, escrow, shop, background check, Connect, and payment failures no longer reuse `welcome`.
- Catalog documented in `docs/M16_NOTIFICATIONS.md` (`EMAIL_TEMPLATE_CATALOG`).

---

## [0.28.11] — 2026-11-30

### Fixed (Stripe Embedded Checkout create)

- **Payment failed on start:** Stripe rejects `branding_settings.logo` / `icon` for `ui_mode: embedded_page`. Removed them; keep color/name branding. Session create errors are caught and returned cleanly.

---

## [0.28.10] — 2026-11-30

### Fixed (pilot verification document cards)

- **Attached file row:** stop side-by-side squeeze of file chip + Replace/Remove; stack full-width file status then equal-height action buttons.

---

## [0.28.9] — 2026-11-30

### Fixed / improved (Embedded Checkout quickstart + transactional email)

- **Stripe Embedded Checkout branding:** sessions use `ui_mode: embedded_page` with RAS `branding_settings` (dark background, gold button, logo), `billing_address_collection: auto`, and `redirect_on_completion: if_required` so card payments complete in-page.
- **Checkout UI:** tighter overlay shell matching Stripe’s embed width; `onComplete` confirms via `/api/stripe/confirm-checkout`; `GET /api/stripe/session-status` for return-page status.
- **HTML email templates:** all notification emails render branded dark-aviation HTML + plain text with dashboard CTA links.
- **Payment notifications:** force-email coverage for membership, instructor, escrow fund/release, change orders, payout setup, Connect enabled, background check, shop order place/pay/status, and payment failures.

---

## [0.28.8] — 2026-11-30

### Changed (platform-wide embedded Checkout)

- **No hosted Checkout redirects:** membership, instructor, background check, shop orders, escrow, change orders, and client card setup use Stripe **Embedded Checkout** (`ui_mode: embedded_page`) inside RAS panels.
- Shared `StripeCheckoutPanel` + `useEmbeddedCheckout`; APIs return `clientSecret` + `publishableKey` instead of `checkoutUrl`.

---

## [0.28.7] — 2026-11-30

### Fixed (Connect create + webhook fulfillment)

- **Payout account create:** switch to Stripe **Accounts v2** recipient accounts (Accounts v1 create is blocked on this Stripe account).
- **Checkout return safety net:** `POST /api/stripe/confirm-checkout` fulfills paid sessions when webhooks lag; shop order detail uses it with `session_id`.
- **Docs:** production `STRIPE_WEBHOOK_SECRET` must match the Dashboard endpoint signing secret (`400 Invalid signature` otherwise).

---

## [0.28.6] — 2026-11-30

### Changed (Stripe Connect — embedded, no redirect)

- **Payouts:** Stripe is the required provider; onboarding runs in an in-page Connect container (`Account Session` + `@stripe/react-connect-js`), not a Stripe-hosted redirect.
- **Register (pilots):** after account creation, choose **Connect Stripe now** or **I’ll do this later** (register fields remain email / password / role only).
- New Connect accounts use controller-based Stripe accounts suitable for embedded components.

---

## [0.28.5] — 2026-11-30

### Fixed / improved (pilot dashboard UX)

- **Squadron evidence:** View evidence opens `/dashboard/pilot/squadron-voting/[ballotId]/evidence` with full case data.
- **Background check:** Stripe return confirms via `session_id`, inline progress steps, removed stale “demo” pay copy; awaiting-review state after payment.
- **Payouts:** Stripe Connect return/refresh refreshes status; inline setup steps; no fake demo complete when Stripe missing.
- **Reviews / certificates / shop orders / verifications:** layout and typography polish; verification file + actions inline; certificates link to verification uploads.

---

## [0.28.4] — 2026-11-30

### Fixed (dynamic payment status updates)

- **Live booking payments:** `BookingPaymentSection` always loads the Payment row (not only after complete) and shows **Pay now** while `pending`/`failed`.
- **Checkout return polling:** shared `useCheckoutReturnPoll` refreshes booking, billing, background check, shop, and bookings list until webhook status lands.
- **Precise return URLs:** escrow / change-order success land on the **booking detail** page (`?payment=success` / `?change_order=success`).
- **Failed payments:** webhook marks Payment `failed` on `checkout.session.async_payment_failed` / `payment_intent.payment_failed`.
- **Status copy:** human labels (Awaiting payment / In escrow / Paid out / …) across payment UI.

---

## [0.28.3] — 2026-11-30

### Fixed (Instructor scenario)

- **Activate + Stripe:** Instructor dashboard now redirects to Checkout (`checkoutUrl`) instead of jumping to Students before payment.
- **Return URLs:** Instructor Checkout success/cancel land on `/dashboard/pilot/instructor`; success polls webhook then opens Students (sidebar refresh).
- **Subscription activate:** same Students handoff after demo/paid activation; webhook notifies with the student discount code.

---

## [0.28.2] — 2026-11-30

### Fixed / hardened (payment + dispute + platform security)

- **Full-platform security suite:** `platform-security.test.ts` — no eval/unsafe SQL, upload auth, cron/webhook gates, support file ACL, env hygiene, production hard-block for test instant delete.
- **Test instant delete:** forced **off** when `VERCEL_ENV=production` even if allow flags are set.

### Fixed / hardened (payment + dispute security)

- **Full dispute refund:** Stripe refunds the **job amount only** — 6% service fee is never refunded (Terms).
- **Card chargebacks:** webhook handles `charge.dispute.created` / `charge.dispute.closed` → pause/resume escrow.
- **Cron auth:** production requires `CRON_SECRET`; shared `requireCronAuth` on release + purge crons.
- **Tests:** `src/lib/security/payment-security.test.ts` added to `npm run security:check`.
- **Guide:** `docs/PAYMENT_DISPUTE_TEST_GUIDE.md` — how to UAT escrow, disputes, change orders, chargebacks.

---

## [0.28.1] — 2026-11-27

### Added (early payment gaps)

- **Change-order Stripe charge:** accepting a change order on held escrow opens Checkout for delta + 6% fee; webhook marks `charged`, updates payment ledger, and Transfers the pilot’s share of the increase. Pending unpaid escrow folds the delta into the main Checkout totals instead.
- **Escrow approval reminders:** cron `/api/cron/release-payments` emails clients at day 7 and day 12 after delivery submit (before 14-day auto-release).
- **Invoice PDF:** `GET /api/client/payments/[id]/invoice` + enabled PDF download on client Billing.

### Schema

- `BookingChangeOrder.stripeCheckoutSessionId`; `Payment.changeOrderReleasedNet`, `escrowReminder7SentAt`, `escrowReminder12SentAt`. Prisma client schema version → 56.

---

## [0.28.0] — 2026-11-27

### Added (RAS Payment Record v6 + Terms Additions — Wave 1 non-Stripe, then Stripe test-mode)

- **Terms:** live `/terms` updated with draft clauses (6% service fee, escrow/14-day release, 21-day booking window, change orders, refunds/commission, disputes 3-day+48h vote, background check, reviews, tax, membership) — pending counsel final review. `TERMS_LAST_UPDATED` → November 27, 2026.
- **21-day booking window:** `src/lib/bookings/booking-window.ts` — validated at job post and booking accept; exact RAS error string.
- **Disputes:** 3-day agreement period before squadron vote; voted/not-voted roster (admins + eligible commanders); `SQUADRON_MIN_VOTES = 5`; Super Admin `custom_split` / full refund / 85% payout via `computeDisputeSplit`.
- **Reviews:** free client reconsideration request; weighted ratings (365-day half-life); admin hide requires policy reason codes.
- **Background check:** `PilotBackgroundCheck` + pilot/admin pages; $20 via Stripe Checkout when configured (demo fallback); 30-day marketplace gate from admin acceptance.
- **Tax + payouts UI:** client legalName / taxId in preferences; `/dashboard/pilot/payouts` Appendix B guide + Connect Account Link.
- **6% service fee + change orders:** `SERVICE_FEE_RATE`, payment breakdown UI, `BookingChangeOrder` (+20% cap, client accept).

### Added (Stripe test-mode — Phase 1–2)

- **Core:** `src/lib/stripe/` — client, config, money, customer, checkout, connect, escrow, webhook. See `docs/STRIPE_TEST_MODE.md`.
- **Schema:** `User.stripeCustomerId`; Connect fields on pilot; Payment escrow fields; `StripeWebhookEvent`. `db.ts` guard v55.
- **Webhook:** `POST /api/stripe/webhook` — Checkout completion + Connect `account.updated`.
- **Checkout:** membership / Fast Forward / instructor / background check / shop / job escrow when keys exist; demo fallback otherwise.
- **Connect Express:** `/api/pilot/payouts/connect`; payout UI redirects to Stripe.
- **Job escrow:** pay job + 6% at booking; Transfer on approval or 14-day cron; disputes → `held_dispute`.
- **Client billing:** saved cards list / add / remove; Pay now on unpaid bookings.

---
## [0.27.140] — 2026-11-27

### Added (RAS Payment v6 — review rules, no paid buy-back)

- **Free review reconsideration:** `ReviewReconsiderationRequest` — pilot asks the client to reconsider a published <5★ review (`/api/pilot/reviews/reconsideration`); client keeps or updates the rating (`/api/client/reviews/reconsideration[/id]`). Nothing is hidden/deleted without the client. Legacy lifetime reset remains as admin/legacy.
- **Weighted ratings:** `weightedAverageRating` (`src/lib/reviews/weighted-rating.ts`, exponential decay, 365-day half-life, 0.1 floor) now drives public/pilot/client-offer/Captain's Club/dashboard averages. Unit tests added.
- **Admin removal reason codes:** `abuse | fraud | off_platform | tos | dispute_void` required when hiding a review; stored on `Review` (`moderationReasonCode`, `moderationNote`, `moderatedAt`, `moderatedByUserId`) and shown in `AdminReviewsModerationPanel`.
- Schema: run `prisma db push` (additive). Prisma client schema version → 52.

---

## [0.27.139] — 2026-11-25

### Fixed (Final Testing QA — B6)

- **Notification timestamps by region:** bell times render in the user’s operating-region timezone (pilot: first selected region; client: billing country / project area; admin: America/Chicago), with a short zone label. Delivery stays immediate — no quiet-hours hold.

---

## [0.27.138] — 2026-11-25

### Fixed

- **Dispute resolve without payment method:** Admin can close disputes without Stripe/saved cards. Resolution updates booking status and records the outcome; payment ledger updates are best-effort until payments ship.

---

## [0.27.137] — 2026-11-25

### Changed

- **Critical emails:** Disputes, squadron voting (open/close), job approval queue, wing requests, verification outcomes, bid accepted, booking completed, instructor invites, and support chat now send email when SMTP is configured (forced past preference opt-outs). Squadron open also emails eligible A-4+ voters.

---

## [0.27.136] — 2026-11-25

### Added

- **Forgot password:** `/forgot-password` requests a one-hour email link; `/reset-password?token=` sets a new password (same strength rules as register). Login includes **Forgot password?** SMTP required on Production for real delivery; local/dev logs the link when SMTP is unset.

---

## [0.27.135] — 2026-11-25

### Fixed

- **Test instant delete URL:** failures now show an alert (no silent console-only fail), retries work after a failed attempt, `delete` is accepted as an alias for `deleteUser`, and local `next dev` enables `?instantDelete=1` without an env flag. Production still needs `ALLOW_TEST_INSTANT_DELETE=true`.
- **Hard delete:** stronger marketplace cascade + clearer Prisma error text; Fleet & Personnel **Delete** now permanently wipes members (`?permanent=1`). Member profile “Deactivate” remains the 30-day grace path.

---

## [0.27.134] — 2026-11-19

### Fixed (Final Testing QA)

- **P-OPEN2 — profile draft retention:** unsaved pilot profile edits persist in `sessionStorage` while editing; Verification / Request Wings links flush the draft first so leaving Profile does not wipe fields.
- **P-OPEN3 — manual verification submit:** document uploads stage as `draft`; pilots review then click **Submit for Verification** (`POST /api/pilot/verifications/submit`) to move drafts to admin `pending`.
- **C20 — client button heights:** primary client dashboard / post-project / my-projects / project-bids / find-pilots actions unified to **2.5rem** to match `.ras-btn`.

---

## [0.27.133] — 2026-11-13

### Changed

- **Talk to Support icon:** life buoy instead of headphones so it reads as help/support, not music.

---

## [0.27.132] — 2026-11-13

### Changed

- **Talk to Support:** replaced the bottom-corner full button with a right-edge icon tab (headphones). Hover expands “Support”; click opens the chat. Unread stays a small badge. Avoids overlapping page actions.

---

## [0.27.131] — 2026-11-13

### Fixed

- **View listing 404:** pilots who already submitted a proposal can always reopen the job listing, even when the mission is assigned/closed or missing `approvedAt` (QA Squadron Vote Mission seed). Future squadron seed sets `approvedAt`.

---

## [0.27.130] — 2026-11-13

### Fixed (client video — pilot profile edit)

- **Pilot profile edit:** approved/active profiles stay view-locked by design; primary **Edit profile** / **Save Profile** actions sit under the Profile Complete card (sticky on mobile). Viewing/Editing mode pill replaces long banners; Cancel restores saved values.
- **Location:** separate **City**, **State / Province**, and **Country** fields (plus service radius in miles).
- **Service regions:** pilots can select admin-managed operating regions (North America, Middle East, etc.) on the profile; defaults seed eight regions.

---

## [0.27.129] — 2026-11-13

### Fixed (audit follow-up from Client / Pilot / Admin strict passes)

- **Post-project review:** when travel is No, hide Lodging/Transportation cards (step-bleed).
- **Find Pilots:** gold search clear (X) control.
- **Request More Info:** admin must select specific document(s); no longer stamps every pending card.
- **Complete Job:** shown after resubmit (`awaiting_review`), not while revisions are still open.
- **Squadron vote UI:** buttons disable after vote; party dispute ids block voting in UI.
- **Delivery remove:** pilot can Remove draft/revision deliverables (DELETE API).
- **Subscriptions:** “Preview Pricing” label (was Preview Pilot View).

---

## [0.27.128] — 2026-11-13

### Fixed (Final Testing strict re-audit)

- **Post-project reference files:** per-file Remove control (QA HTML delete-upload gap).
- **Admin commissions:** “Preview Pricing →” + “Full configuration →” (alias to settings).
- **Pilot profile strength:** live Location uses city/region from the location field; Country moved next to Location.
- **Notifications:** click navigates with `router.refresh()`; delivery panel refetches on focus/visibility (revision stale UI).
- **Submit for Client Review:** always that label, larger primary CTA (no mislabeled “Complete Job” on resubmit).
- **Pilot bid date:** `PostProjectDateField` dd/mm/yyyy (native `type=date` removed).
- **30-day grace:** admin pilot/client “delete” soft-deactivates; daily cron `/api/cron/purge-deactivated` + login-time purge after window.

### Docs

- Honest Final Testing status: `docs/FINAL_TESTING_STRICT_AUDIT_NOV13.md`.

---

## [0.27.127] — 2026-11-13

### Added

- **Review reset (lifetime once):** `PilotProfile.reviewResetUsedAt`; approved reset blocks further requests; admin audit history (resolver email + review IDs); pilot fee note TBD (no Stripe).
- **Roles glossary:** `docs/ROLES_RANKS_STATUSES.md`; Super Admin can PATCH staff between Moderator/Admin; Squadron Lead display includes grade title when present.
- **Live pricing sync:** `/pricing` merges admin `SubscriptionPlan` Fast Forward fees / recommended / feature bullets.
- **Client feedback status:** `docs/CLIENT_FEEDBACK_DEV_TASKS_STATUS.md` updated for non-pay / non-region scope.

### Fixed

- **Squadron voting:** cannot change or re-cast a ballot vote after submitting.
- **Uniform shop cart:** qty +/−, remove line, shipping + est. total before checkout (demo pay unchanged).

### Tests

- Squadron ballot time-left edge cases; commission 15% calc unit tests.

---

## [0.27.126] — 2026-11-13

### Added

- **Final QA automation:** `npm run qa:final` runs Playwright + focused unit checks for Done checklist rows (`scripts/final-qa/`). Supports `FINAL_QA_BASE_URL` for local or Production.

### Fixed

- **Login form:** `method="post"` so a pre-hydration submit cannot put credentials in the query string.
- **Admin configuration alias:** `/dashboard/admin/configuration` redirects to `/dashboard/admin/settings` (fixes Preview Pricing / Full configuration 404).

---

## [0.27.125] — 2026-11-10

### Added

- **Test instant account delete:** While testing, enable `ALLOW_TEST_INSTANT_DELETE=true` (or set `TEST_INSTANT_DELETE_TOKEN`) and reload a pilot/client dashboard URL with **both** `?instantDelete=1&deleteUser=exact@email.com`. Only that signed-in email is hard-deleted; mismatch aborts.

---

## [0.27.124] — 2026-11-10

### Fixed

- **Client profile Save:** POST create-or-updates when an admin draft profile already exists (no more generic create failure). Ignores raw `data:`/`blob:` logo previews. Save keeps local profile state so the next click uses PATCH.

---

## [0.27.123] — 2026-11-10

### Added

- **Pilot Squadron Voting:** A-4+ pilots get `/dashboard/pilot/squadron-voting` to review open ballots, view evidence, and cast peer votes (client vs pilot). Dispute parties cannot vote on their own case. QA seed: `npx tsx scripts/seed-squadron-ballot-scenario.ts`.

### Notes

- Checklist refreshed to v0.27.123. Six rows still blocked on Stripe/shop/timezone.

---

## [0.27.122] — 2026-11-10

### Fixed

- **Marketing hire CTAs:** Hire buttons hidden for signed-in pilots (dual-path + About CTAs).
- **Public Find Pilots:** Marketing directory links to `/pilots/[id]` (not client dashboard routes) and lists only public pilots.
- **Post-project persist:** Job create stores normalized `postProjectJson` (travel amounts cleared when not covered) and nulls budget fields unless quote type is fixed budget.
- **Client first login:** Empty overview (stats + recommended pilots) renders before a ClientProfile row exists.
- **Pilot first login:** Incomplete-pilot deep links no longer hard-redirect to Profile; OnboardingGate overlay keeps screens visible.

### Notes

- Checklist refreshed to v0.27.122. Remaining Partial: Pilot #21 squadron voting scenarios. Six rows still blocked on Stripe/shop/timezone.

---

## [0.27.121] — 2026-11-10

### Fixed

- **QA re-verify (Final Testing restart):** Pilot verification cards show **AMENDMENTS REQUIRED** (not pending) and surface admin comments. Post-project no longer bleeds fixed-budget/travel amounts into payload/review; server rejects completion before deadline. Specialty service chips no longer auto-light Custom. Admin job queue prefers contact name; verification labels use catalog slot titles.

### Notes

- Superseded open Partials closed in 0.27.122 (client empty overview; incomplete-pilot redirects).

---

## [0.27.120] — 2026-11-10

### Changed

- **Public profile credentials:** Clearer section dividers + gold underlines; equal wing cards; verification/certificate chips hug content (no stretched width), Services-sized type.
- **Public profile PDF:** Off-screen light-theme capture (no live-page color flash). Excludes hire/chat/action controls. Multi-page A4 packs content top-to-bottom (no centered page gaps).
- **Hydration:** `suppressHydrationWarning` on `<html>` for browser-extension attribute noise (e.g. `bbai-tooltip-injected`).

---

## [0.27.119] — 2026-11-10

### Fixed

- **Public profile PDF:** Rebuilt as a clean **single-page** Letter export (Helvetica, two-column card layout, truncated sections). No second page; readable sans instead of ornate certificate fonts.
- **Public profile wings layout:** Full-width credentials panel under the hero. Wings render as cards (art on top, title below). Verifications / certificates chips widened. Highest-wing aside art remains enlarged.

---

## [0.27.118] — 2026-11-10

### Added

- **Public profile PDF:** Download PDF button at the top of public pilot profiles (`GET /api/pilots/[id]/pdf`) exports the same profile content (identity, services, wings, verifications, certificates, equipment, reviews).

### Changed

- **Public profile wings layout:** Wing badges use a larger `xl` size (~2× prior), highest-wing art doubled again, and wings / verifications / certificates are separated into clearer labeled rows with improved spacing.

---

## [0.27.117] — 2026-11-05

### Changed

- **Global geo (US default):** Pilot profile onboarding and client post-project location use `CountrySelect` with default **United States**.
- **Support hours / no auto-replies:** Removed automatic system confirmation message on new support chats. Widget + contact page post M–F 9 AM–5 PM CST hours, closed U.S. holidays, 48h weekday / 72h weekend-holiday reply SLA; live staff support only.
- **Pilot profile wings ~200%:** Highest-wing and wing badge display sizes doubled on public profile and pilot profile onboarding preview (`WingBadge` `lg` + CSS).

### Notes

- Stripe / bank payout wiring still blocked pending a 30‑minute client call (payment details not updated yet).

---

## [0.27.116] — 2026-11-03

### Fixed

- **Approval emails:** Pilot approve/reject now **awaits** notification + SMTP (no fire-and-forget drop on serverless). Client admin Approve also sends email. Critical approval mail uses `forceEmail` so preference toggles cannot silently block it. `notifyAsync` uses Next.js `after()` when available.

### Notes

- Still requires SMTP env (`SMTP_HOST` / `SMTP_URL`, etc.) on production. Seed `*.local` addresses remain non-deliverable by design.

---

## [0.27.115] — 2026-11-03

### Fixed

- **Admin profile approvals restored:** `/dashboard/admin/pilots` and `/dashboard/admin/clients` are approval queues again (no longer redirect-only). Sidebar links + Users roster shortcuts. Client member action labeled **Approve profile**.

### Notes

- Existing approve/reject APIs were unchanged; this restores the UI entry points that had been redirected into Users-only.

---

## [0.27.114] — 2026-11-03

### Fixed

- **Proposal submit:** Draft applications no longer block the proposal form (`canApply` ignores drafts); job detail links drafts to Continue draft; `pilot_quotes` skips client budget min/max; terms confirm re-validates before POST.
- **Verification uploads:** Cards show a clear “File attached” panel with filename (and open link) plus a full-width Remove control.

### Notes

- Client checklist items 1–11 remain complete except Stripe (#4) and geo/phone (#7), which stay blocked on client.

---

## [0.27.113] — 2026-11-02

### Fixed

- **Morosoft sticky reopens:** Incomplete client/pilot home keeps overview + persistent complete-profile banner; post-project under-field errors on all steps; custom reference file picker; review footer Back stays right; job-approval close gold; public `/pilots/[id]` passes `viewerRole` for client access to approved pilots; proposal attach shows filename instead of bare “Choose file”.
- Checklist reconciled against `Final_Testing_QA_Checklist_v3 (1).pdf` stickies + verification screenshot QA.

### Notes

- Still blocked on client: Stripe/billing/invoice, geo/phone, SMTP realtime, support automation, shop product artwork, notification timezone.

---

## [0.27.112] — 2026-11-02

### Fixed

- **Verification — Government ID:** Separate front and back upload slots; pending identity no longer blocks the other side (catalog-scoped conflict / replace).
- **Verification — FAA vs EASA:** Path toggle shows FAA Part 107 or EASA class cards (not both); A-4+ requires only ID front+back, one pilot certificate (FAA or EASA), and aircraft registration. Insurance and extras stay optional.

### Notes

- Addresses client QA on identity multi-image upload and dual-authority certificates.


---

## [0.27.111] — 2026-11-02

### Fixed

- **Onboarding message:** Incomplete client/pilot home no longer hard-redirects away; persistent complete-profile banner stays on dashboard home.

- **Find / View pilot:** Admin pilot approve sets `isPublic`; clients can view approved pilots in Find a Pilot even if the public flag lagged; quote “View profile” uses dashboard path.
- **Hire CTAs:** `PublicPilotProfile` defaults `showHire` off (callers must opt in); Hire a Captain already null for pilots.
- **Admin client:** Activate profile action + note that jobs are approved in Job Approval.
- **Proposals:** Blocked submit shows the real reason instead of a silent redirect.
- **Post a project:** Budget fields only for fixed_budget; review Back aligned right.

### Notes

- Addresses Morosoft sticky comments on Final Testing QA Checklist v3 (reopened “Done” rows). Stripe/geo/SMTP/shop assets remain client-blocked.

---

## [0.27.110] — 2026-10-30

### Fixed

- **Certificates:** Editable recipient name on manual issue; Generate PDF scrolls to and highlights the issued row.
- **Personnel:** Role column prefers grade title (e.g. A-6 Captain); wings column lists wing titles instead of a count.
- **Verification (pilot):** Remove upload for non-approved docs; per-card file errors; 5MB/type copy; switching wing type clears draft uploads.
- **Verification (admin):** In-modal document preview with original filename; View Profile retained.
- **Profile / membership:** Insurance section on pilot profile; instructor code field error + discounted enroll price display.
- **Admin config:** Disabled security toggles labeled preview-only with helper copy.
- **Post a project:** Field-level errors on Budget & Timeline; consistent button min-height.

### Notes

- Remaining checklist blockers need client input: Stripe, geo/phone, support automation, shop product artwork. See `docs/FINAL_TESTING_QA_CHECKLIST.md`.

---

## [0.27.109] — 2026-10-30

### Fixed

- **Admin member edit:** Restored GET/PATCH on `/api/admin/users/[id]`. Billing address shows and saves as a readable line (JSON storage preserved). Client command bar keeps Edit/Suspend only — no global Jobs/Bookings/Payments shortcuts.
- **Notifications:** Admins get job-approval alerts when a client submits a job; wing-request submit notifies staff.
- **Pilot jobs:** Applied listings stay open after the job leaves open bidding. `pilot_quotes` proposals are not capped by fixed budget max.
- **Proposals:** Portfolio links start empty with Add/Remove; attach hint lists PNG/JPG/WEBP/GIF/PDF.
- **Verification portal:** View Profile opens the admin member page (`userId` on DTO).
- **UI polish:** Certificate overlay text no longer clips trailing letters; portfolio/avatar modals wider with preview spacing; gallery titles show up to two lines.

### Notes

- Checklist Partials closed where code evidence exists: `docs/FINAL_TESTING_QA_CHECKLIST.md`. Stripe / geo / support automation still blocked on client.

---

## [0.27.108] — 2026-10-30

### Fixed

- **Hire hierarchy:** Guests go to client register; logged-in clients hire via post-project / Find a Pilot; logged-in pilots cannot hire another pilot. Browse more pilots opens the client dashboard directory. Hire a Captain follows the same rules.
- **Onboarding:** Client and pilot dashboards stay visible with a complete-profile gate instead of a silent bounce. Profiles default to view mode with Edit. Service chips no longer dual-select. License number is on the pilot profile. A-1 Fast Forward stays disabled; A-6 Captain profiles show Captain’s Club copy.
- **Post a project:** Expected completion date on Budget & Timeline, date-conflict validation, Back control on the right, completion date removed from Requirements.
- **Revisions:** Pilot notifications open the delivery section; Complete Job appears after a revision request; clients no longer see their own revision note as a prompt.
- **Verification:** Request more info sets Amendments Required and keeps the applicant in the queue (does not reject). Staff can cast squadron votes for QA dispute scenarios.
- **Admin:** Personnel list prefers person name over company; Full configuration links to Settings; unused New briefing control removed.

### Notes

- Stripe test billing, invoice PDF download, country/phone rule, and automated support chat remain **blocked on client answers**. Checklist: `docs/FINAL_TESTING_QA_CHECKLIST.md`.

---

## [0.27.107] — 2026-10-21

### Fixed

- **Pilot profile progress %:** Profile Strength on the profile page and dashboard now share one weighted calculator (name, photo, bio, location, services, portfolio, equipment, compliance, insurance) so the percentage matches the checklist.

---

## [0.27.106] — 2026-10-21

### Fixed

- **Profile gallery:** Pilots add/edit/remove Flight Gallery items in a modal on the Profile page — no redirect to `/portfolio`, so onboarding form data is not lost.

---

## [0.27.105] — 2026-10-21

### Fixed

- **Pilot profile completion (hardening):** Draft profile is created on first dashboard visit so Portfolio/Verification persist; **Save draft** vs **Submit for review**; specialty service chips no longer fail validation; rejected pilots can resubmit; incomplete pilots get a slim nav (no bounce-wipe); Certificates/Wings links hidden until submit; settings/support available during onboarding; home redirects straight to Profile.

---

## [0.27.104] — 2026-10-21

### Fixed

- **Pilot Portfolio during onboarding:** Opening Portfolio from Profile no longer bounces back to Profile (which cleared unsaved fields). Portfolio is allowed before onboarding is marked complete.

---

## [0.27.103] — 2026-10-21

### Fixed

- **Admin delete member:** Hard-delete no longer fails on heavier pilot/client accounts (transaction timeout raised so related rows are removed and the `User` row is deleted from the database).

---

## [0.27.102] — 2026-10-21

### Added

- **Admin delete member:** Fleet & Personnel roster and member profile can permanently delete pilot/client accounts (`users:edit`). Confirm dialog; cannot delete own account or Super Admin. Admin/Moderator delete remains Super Admin only.

---

## [0.27.101] — 2026-10-15

### Fixed

- **Email confirmation order:** Verify links hit a server GET that confirms once, then redirects to a success page. Repeat clicks no longer show “Invalid or expired.” Welcome email/notification only fires on the first successful confirm (after the confirmation email), never twice.

---

## [0.27.100] — 2026-10-15

### Changed

- **Password policy:** Register and password-change require 10+ characters with uppercase, lowercase, a number, and a special character.

### Fixed

- **Confirmation email:** HTML + text verification messages; clearer messaging when SMTP send fails; production register blocked if SMTP is not configured; resend reports real send failures; verify links prefer `AUTH_URL` / production host.

---

## [0.27.99] — 2026-10-14

### Fixed

- **Instructor invites:** Sending a student invite creates an in-app notification so the student can acknowledge (accept/decline) on Membership.
- **Instructor page:** “How students join” is shown only when the instructor add-on is active (not to locked/non-instructor pilots).

---

## [0.27.98] — 2026-10-14

### Fixed

- **Rank progress:** Sidebar bar now tracks days into the current membership year (new accounts stay ~0%), not profile-completion strength that jumped to 60%.
- **Students nav:** Students is a sidebar item under Business, shown only when the instructor add-on is active (`/dashboard/pilot/students`).

---

## [0.27.97] — 2026-10-13

### Fixed

- **Personnel Directory roles:** Display titles are centralized in `personnel-role-labels.ts` (renameable). **Squadron Lead** now means active instructor add-on — not merely A-4 eligibility. Other pilots show membership grade name; Elite Pilot remains A-5+.

### Added

- **Instructor Students tab:** Unlocks after instructor add-on. Roster of code-linked students; invite existing members (accept/decline on Membership); award Silver/Gold Basic Wings from the roster.

---

## [0.27.96] — 2026-10-07

### Fixed

- **Production build:** `pilot-profile-strength` no longer imports `@/lib/pilot/profile` (Prisma/better-sqlite3), which Turbopack was pulling into the client profile bundle.

---

## [0.27.95] — 2026-10-07

### Added

- **Email verification:** New accounts must confirm email before login/profile (no silent auto-login). Resend + `/verify-email` flow.
- **Per-user invite codes:** Unique `RAS-…` codes; invitees get 10% membership discount; inviters stack 10% per invite up to 50% for one year; 10 invites/year promotes one grade. Shown on membership page.

### Changed

- **Default grade:** New pilots show A-1 Student; rank progress uses real profile strength (not hardcoded 62%).
- **Licenses / location:** Country fields are dropdowns defaulting to United States.
- **Profile photos:** Avatar/logo upload limit raised to 10MB; mime sniffing for empty File.type.

### Fixed

- **Preview Public Profile:** Owners can preview their profile before approval/public listing.
- **Admin grade reset:** Progress bar no longer stuck at 62% after grade changes.

---

## [0.27.94] — 2026-09-25

### Changed

- **Theme alignment (full platform):** Shared `.ras-panel` / auth card primitives for booking payment, delivery, dispute, and review surfaces; login/register/waitlist shells; admin messages/bookings/conversation/dispute/support leftovers; public jobs list cards use warm gold-border panels instead of flat gray/white stacks.

---

## [0.27.93] — 2026-09-24

### Fixed

- **Client messages:** Close (×) dismisses the thread without auto-reopening the first conversation.
- **Client profile strength:** Company Details completes from company name alone (role title optional).
- **Client settings:** Notification preference PATCH merges without wiping project types or profile photo.
- **Certificates:** Form 50 footer revision updated (SEP 26); Captain date overlays realigned on the printed blanks.
- **Wings / notifications:** Admin wing assign always notifies (including already-held); Digita Wings list unchanged (newest earned first); sidebar unread badge uses high-contrast dark text on gold.
- **Contracts / fees:** Message Client only when a conversation exists; Open Dispute opens the form via `#dispute`; payment summaries ignore legacy 10–14% grade fees and show platform 15%.
- **Squadron voting:** Cast vote requires active membership grade A-4+.
- **Admin support:** Thread layout — ticket / messages / reply flex polish; system bubbles no longer clip awkwardly.
- **Admin reviews:** After Set 5★ / Hide / Publish, filter jumps to the matching view so actions feel complete.

### Deferred

- Stripe / live card billing / escrow
- Full Squadron peer electorate product beyond grade gate + existing admin ballot

---

## [0.27.92] — 2026-09-19

### Fixed

- **Registration open:** New client/pilot account creation is enabled by default (was gated closed). Set `REGISTRATION_ENABLED=false` to pause signups again.

---

## [0.27.91] — 2026-09-19

### Fixed

- **Email delivery:** Skip SMTP to seed/QA addresses (`@dronepilot.local`, `.test`, etc.) so MailChannels no longer bounces undeliverable hosts; real inboxes still send normally.
- **Admin users table:** OPEN PROFILE action alignment — no full-width stretch or ghost underline.

---

## [0.27.90] — 2026-09-19

### Fixed

- **Support chat:** Multi-file attach with remove chips; minimize + close controls; FAB toggles Open/Close; attachment image fallback.
- **Post-project terms:** Policy checkbox layout — Terms link no longer nested inside the ack label (won’t toggle checkbox when clicked).
- **Admin reviews:** Professional layout, filter tabs, success toasts; moderation actions authorized for staff with Users module access.
- **Squadron voting:** Re-enabled Send to Squadron Vote from disputes list; existing ballot flow remains available.
- **Disputes:** Card actions stacked professionally; resolve creates/updates payment ledger using current platform rate.
- **Commission:** Default 15%; admin can change platform % from Commissions ledger (and Configuration); displays use effective/stored rates.
- **Pilot revision flow:** Request Revision opens client conversation with prefilled revision draft; Submit Revisions when client requested delivery changes.
- **Messaging UX:** Client close (×); pending attachment chips with remove on client and pilot threads.
- **CMS Resources:** Featured card + category filters use live CMS data only (no marketing mock featured slug).

---

## [0.27.89] — 2026-09-19

### Fixed

- **Admin_.docx QA (A1–C6):** OPEN PROFILE action alignment; commission ledger `$` + rate; review moderation actions; support reply/attach sticky layout; CMS resources use live data only (no marketing fallback); dispute resolve creates/updates in-platform payment ledger without Stripe; squadron vote CTA deferred/disabled; wing assign ensures default definitions.
- **Pilot fee math:** Platform fee always flat 15% (`$450` on `$3000`) in payment summary and payout maps — legacy grade rates ignored.
- **Proposals:** Bid cannot exceed client budget; rejected/expired map to Rejected (not Accepted); revise capped at +20% with working Save revision.
- **Messaging / revisions:** Close control on pilot messages; Message Client only when a conversation exists; Request Revision routes to delivery page; post-hire messaging deep-links work for client and pilot.
- **Pilot UX:** Choose-file alignment; mandatory-field scroll/toast; proposal tabs alignment; deliverable download uses attachment disposition; review success without full refresh; logged-in pilots hide Hire/Join marketing CTAs.
- **Shop + support:** Patch/cap catalog images; cart thumbnail only for selected/added product; support attachment serve + image fallback to download link.
- **Client:** Offers card polish with counter bid + message + profile; booking Message pilot; terms modal ack layout; `/pilots` internal links.

### Deferred

- Stripe / live card billing / escrow payout rails
- Squadron Vote expansion beyond existing admin ballot UI

---

## [0.27.88] — 2026-09-17

### Fixed

- **Contract delivery date:** Accepting a proposal copies the pilot’s estimated delivery date onto the booking so contracts show the agreed date.
- **Wing catalog sharpness:** Canonical wing tiles use high-res `/wings/request/*` art instead of 44px placeholders (legacy DB paths remapped; custom uploads untouched).
- **Admin invite password:** Show/hide eye on temporary password in Fleet & Personnel invite.
- **Shop order shipping:** Pilot order detail clearly shows Preparing / Shipped / Delivered with ship timestamp when available.

---

## [0.27.87] — 2026-09-16

### Added

- **Admin certificate template delete:** DELETE on template cards at `/dashboard/admin/certificates`. Custom templates (and their issued certs) are removed; built-in RAS templates are deactivated so they are not reseeded.

---

## [0.27.86] — 2026-09-16

### Fixed

- **Certificate create saves:** Custom templates persist reliably — unique slugs, required artwork, create/edit permission parity, overlays + background kept; custom templates always listed after save. Production uploads fail clearly if Blob storage is missing (no ephemeral `/public` writes).
- **Public flight gallery:** Portfolio video/media URLs are clickable on public pilot profiles.
- **Shop Category / Digital / Low-stock threshold:** Persisted on `UniformProduct` and round-trip through create/edit.
- **Notification preferences:** Email delivery respects pilot/client notification toggles (in-app still delivered).
- **Pilot avatar:** Upload persists immediately when a profile exists; extras merge no longer risks wiping other fields.
- **Client primary email:** Shown read-only (account email) instead of a fake editable field.
- **Admin capability flags:** Certificates / Shop / Badges Create·Edit·Assign buttons match API permissions (no more OR that shows actions staff cannot complete).

---

## [0.27.85] — 2026-09-15

### Fixed

- **Fine-tune layout:** X / Y / size / width sit in a compact editable 2×2 grid under Position (no accordion pushing Template details down).
- **Drag grab jump:** Overlay drag keeps pointer offset from the field anchor and ignores tiny click noise / center-snap so fields stay put until you actually move.
- **Remove control:** Minimal plain `X` on overlays (no red circle badge).

---

## [0.27.84] — 2026-09-15

### Fixed

- **Certificate field remove:** Editable overlays show an × control to remove a dragged field quickly (keeps at least one field).
- **Certificate preview data:** Live / fullscreen / issue previews use consistent sample name, member #, grade, date, and cert number so saved templates show real-looking overlays.
- **No stretch:** Certificate canvas background uses `object-fit: contain` (was `fill`) so artwork and text keep true aspect on preview and assign.

---

## [0.27.83] — 2026-09-15

### Fixed

- **Certificate templates stick on save:** Canonical ensure is seed-if-missing only — no longer overwrites admin metadata or clears wing/captain overlay positions on every engine load.
- **Manual issue fields:** Derived from saved overlay checklist when present (not full layout defaults), so trimmed custom field sets no longer demand unused grade/date inputs.
- **Template edit:** Stop forcing `DEFAULT_CERTIFICATE_BODY` on every save; create uses layout-appropriate body, edit leaves existing body untouched.

---

## [0.27.82] — 2026-09-15

### Added

- **Admin revoke wings/badges:** `DELETE /api/admin/wings/[id]` plus Revoke on Achievements recent awards and pilot profile wing list (requires badges assign permission).
- **Admin delete management users UI:** Delete on Fleet & Personnel roster (Admin/Moderator rows) and Staff Permissions detail panel (Super Admin; API already existed).

---

## [0.27.81] — 2026-09-15

### Changed

- **Public pilot profile:** Perfect-pass alignment to Figma `1604:2258` — hero border `#2a2a2a`, 22px hero padding / 282×328 photo, 4-col metrics with services span-2, certificate 2-col gaps, gallery 152px media, soft empty states.
- **Hero A-6 pill:** Compact 32px horizontal insignia + `A-6` + `Captain` (Figma), not stacked MembershipRankBadge.
- **Mid grid:** Certs|Ratings then Drones+Payloads|Membership; equipment column stretches so no orphan gap above Flight gallery.

---

## [0.27.80] — 2026-09-14

### Changed

- **Public pilot profile:** Aligned `/pilots/[id]` layout to Figma frame `1604:2258` — square hero photo, rating/highest-wing/rank column, membership + certificates row, ratings + equipment, gallery, reviews, CTA (site gold/surface tokens preserved).
- **Profile polish:** Literal `$` hourly-rate icon; hero actions span photo + identity; right-hand stats aligned to photo height.

---

## [0.27.79] — 2026-09-14

### Fixed

- **Home Captain's Club:** Replaced hardcoded mock captains (Alex Morgan, etc.) with live A-6+ public Captains Club pilots from the database.

---

## [0.27.78] — 2026-09-11

### Fixed

- **Aug 21 QA (Client / Pilot / Admin):** Public pilot Message/Hire deep-links open client messages (`?pilot=`) and post-project (`?preferredPilot=`) with guidance banners; job reference files download from project overview; company name marked optional for individuals.
- **Reports tabs:** Admin Reports metric cards switch the chart series (missions / new clients / pilot onboarding).
- **Disputes:** Pilot dashboard disputes list + detail + APIs; admin FILTER menu closes on outside click / Escape; select chevrons visible.
- **Public reviews:** Only 5★ published reviews on public pilot profiles; contract deadlines show US short date + days remaining.
- **Demo seed:** A-1 student linked to A-4 instructor for instructor QA.

### Deferred (unchanged)

- Stripe / billing / escrow, Squadron Vote (commander votes), full Figma visual pass (Google Doc marketing notes).

---

## [0.27.77] — 2026-09-10

### Fixed

- **US dates:** Display dates as Month Day, Year (e.g. September 7, 2026) via shared `formatDisplayDate*` helpers across proposals, messages, notifications, bookings, disputes, shop, certificates.
- **Revise proposal:** Pilots can revise open bids before hire (max +20% vs original) from proposal detail; contracts show Request Revision + clearer Submit Revisions when the client requests delivery changes.
- **Review reset:** Pilot “Request review reset” submits an in-app request (no CMS/support divert). Moderators/admins get `/dashboard/admin/reviews` to approve (hide non-5★) or set ratings to 5★ / hide / publish.
- **Certificates:** Replaced low-res JPEG-as-PNG wings fillables with high-res PNGs; split Form 275 member # vs award date overlays; sniff image magic bytes; retuned Captain Promotion layout for higher-res artwork.

---

## [0.27.76] — 2026-09-03

### Changed

- **Pilot theme audit:** Restyled legacy `PageHeader` pilot pages to match the aviation dashboard theme (bracket header, gold panel titles, dark cards):
  - `/dashboard/pilot/certificates`
  - `/dashboard/pilot/achievements` (Digital Wings)
  - `/dashboard/pilot/shop/orders` and order detail

---

## [0.27.75] — 2026-09-03

### Fixed

- **QA pass (portfolio / proposals):** Portfolio modal clarifies cover-image vs external video link; default type Photoset; main-drone “+” focuses the equipment field when empty.
- Proposal submit supports portfolio links and file attachments (images/PDF); shown on proposal detail.
- Pilot proposals table adds a **Client View** column (Not Viewed / Viewed), separate from Pending/Accepted/Rejected; clients mark proposals viewed when opening Quotes/Offers.

---

## [0.27.74] — 2026-09-03

### Fixed

- **QA pass (Pilot + Client):** Terms acknowledgment no longer unchecks when opening the Terms link; terms link goes to `/terms`; proposal terms modal blocks click-through (higher z-index).
- Password show/hide on login, register, and client/pilot settings.
- Client post-project wizard Back / Edit notes; logged-in clients get Messages + Hire CTAs on public pilot profiles.
- Notification mark-all always available; smaller “0” badge; booking/dispute notification deep-links for pilots; draft proposals link after Save Draft.
- Review form no longer defaults to 5 stars; dark select option colors on pilot marketplace/proposal forms.

---

## [0.27.73] — 2026-09-03

### Fixed

- **Contract workflow:** Completed contracts no longer show Deliver Work. Actions follow booking + delivery state (deliver → awaiting review → revisions/resubmit → complete).
- Contract cards and booking detail use the same status-aware CTAs; cancelled is no longer labeled Completed.
- Deliverables panel copy matches review / revision / completed states for pilot and client.

---

## [0.27.72] — 2026-09-03

### Fixed

- **Mobile polish:** For Clients “5 steps” stacks on phones instead of a hidden horizontal carousel.
- Post-project stepper uses short labels under 480px; admin personnel directory uses stacked cards under 900px.
- Pricing comparison keeps a sticky Feature column and a swipe hint on small screens.

---

## [0.27.71] — 2026-09-03

### Fixed

- **Mobile-first pass:** dashboard drawer locks body scroll, closes on Escape/resize, and uses correct `aria-expanded` / `inert` when closed.
- Pilot My Proposals switches to stacked cards under 900px (no forced sideways table scroll).
- Notification panel fits narrow phones; marketplace filter fields and client welcome title scale better; home dual-hero panels are shorter on small screens; marketing mobile menu locks scroll.

---

## [0.27.70] — 2026-09-03

### Fixed

- Public and dashboard profiles show the **highest earned digital wing**, approved verification credentials, and issued platform certificates.
- Hourly rate field uses a real `$` (no mirrored SVG). Public rate copy uses `$150/hr`.
- Aerial Video and Photography service chips toggle independently; unselected chips no longer look gold/active.
- LICENSE & COMPLIANCE is read-only from approved Verification uploads (FAA Part 107, FAA Aircraft Registration, EASA C-1/C-2/C-3/STS/LPC, Insurance, Business Registration).
- Request Wings is in the pilot sidebar (`/dashboard/pilot/verifications/request-wings`); Certificates remains at `/dashboard/pilot/certificates`.
- Public pilot profile, Request Wings, and profile editor stack more cleanly on phones (single-column wing cards under 480px, wrapping hero stats).

### Added

- Verification catalog entries for EASA classes, FAA aircraft registration, insurance, and business registration.

---

## [0.27.69] — 2026-09-02

### Fixed

- **Platform UX audit:** client nav adds Bookings and Disputes; pilot nav adds Certificates and Digital Wings.
- Correct proposal/job links on dashboard recommended jobs and marketplace cards; remove hardcoded client rating.
- Deliver Work links scroll to `#deliver`; disable non-functional admin briefing and invoice PDF controls.
- Remove distance marketplace filter; update stale bid-accept copy; add retry on billing and reviews fetch errors.

---

## [0.27.68] — 2026-08-28

### Fixed

- **Vercel deploy failure:** stop bundling `pdfkit` into booking and notification API routes — lazy-load certificate PDF code and scope pdfkit file tracing to certificate download routes only.

---

## [0.27.67] — 2026-08-28

### Added

- **Hostinger SMTP** delivery for transactional email when `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASSWORD` are set (e.g. `support@remoteairservice.com`).
- `.env.example` documents Stripe test keys and Hostinger SMTP variables.

---

## [0.27.66] — 2026-08-25

### Fixed

- Production build: import `SendIcon` on the client messages composer (same missing-import pattern as PaperclipIcon).

---

## [0.27.65] — 2026-08-25

### Fixed

- Production build: import `PaperclipIcon` on the client messages composer so `next build` typecheck passes.

---

## [0.27.64] — 2026-08-25

### Fixed

- Public pilot profile now mirrors dashboard extras: service chips (including Thermal/Construction/Emergency), languages, license country, miles for service radius, and a single hourly rate when min and max match.
- Saving a pilot profile now includes a drone or payload still sitting in the text field (no extra Add click required).

### Added

- Admin **Delete** on issued certificates from the certificate engine and from the pilot member profile. Deleting an issued copy removes it from the pilot account and public listing; templates stay in the catalog.

---

## [0.27.63] — 2026-08-25

### Fixed

- Issuing a certificate now **always writes the PilotCertificate row** even if PDF generation or Blob storage fails, so it appears on the pilot account and public profile.
- Pilot **Save Draft** on a proposal persists to the database (status `draft`), not only the browser. Drafts show under My Proposals and can be finished later.
- Portfolio gallery add/edit modal no longer crashes on open (React hooks ran after an early return), so gallery items save (3.15).
- Pilot dashboard earnings, contracts, and proposals cards use live counts and link to those pages (3.13).

---

## [0.27.62] — 2026-08-25

### Added

- Pilot **notification preference** toggles persist on the pilot profile (Neon).
- Marketplace message **file attachments** (images/PDF) persist on the conversation and Vercel Blob.
- Pilot **account deactivation** persists `deactivated` status; signing in within **30 days** restores the account and grade.

### Fixed

- Client billing no longer shows sample invoices or a fake saved card.
- Pilot dashboard reviews no longer display placeholder 4.9 / 47 counts when there are no live reviews.

---

## [0.27.61] — 2026-08-24

### Added

- Admin **Remove** on issued certificates deletes the database record (pilot account + public profile) and the stored PDF.

### Fixed

- File uploads (support, verifications, deliveries, certificates, avatars, shop, CMS) now surface the real storage error and allow overwrite on the public Blob store so attachments no longer fail silently.

---

## [0.27.60] — 2026-08-24

### Fixed

- Certificate issue now **saves the database record even if PDF/Blob storage fails**; the PDF is regenerated on download so issued certificates still appear in the audit trail, pilot account, and public profile.
- Member numbers that were stored as names/slugs are cleared and reassigned as **6-digit IDs starting at 001000**. Certificates and member profiles no longer print a lengthy name in the member-number field.

---

## [0.27.59] — 2026-08-20

### Fixed

- Support chat attachments (and other app-gated Blob writes) no longer call `access: "private"` against a **public** Vercel Blob store. Default is `public`; set `BLOB_ACCESS_MODE=private` only for a private store.

---

## [0.27.58] — 2026-08-20

### Added

- Authenticated **`/api/uploads/image`** route for profile avatars, client logos, portfolio previews, and post-project reference files — stored on **Vercel Blob** when `BLOB_READ_WRITE_TOKEN` is set (local `/public` fallback otherwise).
- `npm run qa:users` creates a fresh Client + approved A-3 Pilot pair for testing.

### Changed

- Pilot avatar, client logo, and portfolio preview uploads no longer use ephemeral data/object URLs; they persist via Blob.

---

## [0.27.57] — 2026-08-19

### Added

- Admin **Squadron Voting** (`/dashboard/admin/squadron-voting`) now matches Figma Peer Moderation (`808:32708`): metrics, client vs pilot vote cards, VIEW EVIDENCE / OVERRIDE / CLOSE EARLY. Send to squadron vote opens a real 48-hour ballot instead of a placeholder.

### Changed

- Admin dispute detail layout: compact case header (DSP id, parties, facts) with a stable two-column thread + actions sidebar.

---

## [0.27.56] — 2026-08-19

### Fixed

- Pilot **Submit Proposal** now opens the Terms popup on Submit Application (and on the off-platform billing acknowledgment) so the required confirm checkbox is in the modal, matching client post-project. Confirm & Submit proceeds from there.

---

## [0.27.55] — 2026-08-19

### Fixed

- Pilot **Submit Proposal** estimated delivery date now uses the same calendar date picker as client post-project (dd/mm/yyyy + popup calendar), instead of the native browser date input

---

## [0.27.54] — 2026-08-19

### Fixed

- Pilot **contract/booking detail** (`/dashboard/pilot/bookings/[id]`) now uses the same OPERATIONS header, gold cards, and action bar as Active Contracts / proposal detail instead of the old light PageHeader layout

---

## [0.27.53] — 2026-08-19

### Fixed

- Pilot **Messages** two-panel layout: conversation list/composer styles now apply (they were scoped only to the client shell), and the chat fills the remaining viewport under the OPERATIONS header instead of overflowing

---

## [0.27.52] — 2026-08-19

### Added

- Rich **client-test seed** (idempotent): grades A-1–A-7, second client, jobs in draft/pending/rejected/open/locked/bidding/assigned/closed, proposal states, in-progress contract + chat + delivery, completed payout + reviews, open dispute. Vercel Production build re-runs seed. See `docs/DEMO_DEPLOY.md`.

---

## [0.27.51] — 2026-08-19

### Fixed

- Pilot **My Proposals** status filters wrap as chips (All / Pending / Revised / Accepted / Rejected / Withdrawn) instead of clipping off-screen; counts sit in badges; `?status=` persists the active filter

---

## [0.27.50] — 2026-08-19

### Added

- Pilot portfolio items can be **edited** and **removed** from `/dashboard/pilot/portfolio` (prefilled editor, preview change/remove, delete confirmation)

---

## [0.27.49] — 2026-08-19

### Fixed

- Profile photos now appear globally after upload: dashboard sidebar, public `/pilots` cards, Find Pilots, recommended pilots, bid cards, messages, marketplace job cards, Captain’s Club, and admin verification identity

---

## [0.27.48] — 2026-08-18

### Added

- **Request Wings** (`/dashboard/pilot/verifications/request-wings`, Figma `1229:6885`): pilots choose Recreational / Student / Aviator / Senior / Master wings, upload evidence, save draft or submit for admin review
- Admin **Remote Aviator Verification** now has a **Wings requests** queue — approve awards the matching digital wing and runs certificate evaluation; deny returns a draft for resubmit
- Distinct from instructor student awards (`InstructorWingRequest`) — this flow is admin-reviewed aviator wings

---

## [0.27.47] — 2026-08-18

### Added

- **Instructor Membership Dashboard** (`/dashboard/pilot/instructor`, Figma `808:3626`): activate $199.99/year A-4+ add-on, generate/copy student discount code, review student wing requests (Silver Pilot / Gold Basic only)
- Students apply instructor codes on Membership for **20% off** the $99.99 basic membership and can request wings; linked students get **15% off** epaulettes/wings in the shop (demo, no Stripe)
- Public `/pilots/[id]` lists active instructors as **Remote Pilot Instructor**

---

## [0.27.46] — 2026-08-18

### Changed

- **Pilot Active Contracts** (`/dashboard/pilot/contracts`): Figma `808:19635` layout — `OPERATIONS / CONTRACTS` bracket header, contract cards with value badge, deadline row, Deliver Work / Message Client / Open Dispute; live bookings API unchanged
- **Pilot Messages** (`/dashboard/pilot/messages`): Figma `808:20108` — `OPERATIONS / MESSAGES` header, job + contract context in chat header; live conversations API unchanged

### Milestone

- **Milestone 3 — Pilot signed off** (`ACTIVE_MILESTONE = 4`); Week 4 Bug Fixes & Hardening unlocked

---

## [0.27.45] — 2026-08-17

### Changed

- **Pilot profile extras persist** (`profileExtrasJson`): call sign, languages, drones, payloads, extra chips, and avatar save with the live profile; Flight Gallery on profile shows `portfolioJson` items
- Public `/pilots/[id]` shows call sign, avatar, equipment chips, and flight gallery
- **Uniform & Insignia Shop** (`/dashboard/pilot/shop`): Figma Container `808:22235` layout — 3-col catalog, cart aside, locked A-6 polo, Configure Polo, rules banner; catalog SKUs and eligibility wired (Stripe still demo)

---

## [0.27.44] — 2026-08-17

### Changed

- **Pilot Submit Proposal** (`/dashboard/pilot/jobs/[id]/proposal`): Figma `1171:4661` layout (split description/requirements, bid form, operational/compliance/pricing, order summary) with live job and proposal fields
- **Submit Application** opens Terms overlay (`1171:5545`); **Confirm & Submit** posts `POST /api/pilot/jobs/[id]/applications`

---

## [0.27.43] — 2026-08-17

### Changed

- **Week 3 remaining pilot screens unlocked** at Milestone 3: Verification, Portfolio, Reviews, Earnings, Membership, Uniform Shop, Support, Settings
- Figma UI pass (layout from Figma, site color tokens): Portfolio `808:21066`, Reviews `808:23643`, Uniform `808:22234`, Support `808:22755`, Settings `808:23194`; Verification/Earnings chrome aligned to marketplace headers

---

## [0.27.42] — 2026-08-11

### Fixed

- **Vercel build:** `prisma db push --accept-data-loss` so CI can apply `User.memberNumber` unique index without interactive confirm

---

## [0.27.41] — 2026-08-11

### Changed

- **Pilot nav pause:** lock Verification, Portfolio, Reviews, Earnings, Membership, Uniform Shop, Support, and Settings behind Week 4 until Figma UI resume

---

## [0.27.40] — 2026-08-11

### Changed

- **Pilot Profile UI** (`/dashboard/pilot/profile`): Figma Main `808:19441` — marketplace header chrome, drones/equipment + payload panel, section order, site color tokens

---

## [0.27.39] — 2026-08-11

### Changed

- **Pilot job detail** (`/dashboard/pilot/jobs/[id]`): marketplace-aligned layout — bracket header, mission/action cards, site tokens

---

## [0.27.38] — 2026-08-11

### Changed

- **Pilot proposal detail** (`/dashboard/pilot/proposals/[id]`): marketplace-aligned layout — bracket header, card grid, field rows, site tokens

---

## [0.27.37] — 2026-08-11

### Changed

- **Pilot My Proposals UI** (`/dashboard/pilot/proposals`): Figma Main `808:18982` — header/tabs/table chrome, uppercase status pills, site color tokens

---

## [0.27.36] — 2026-08-11

### Changed

- **Pilot Locked Jobs UI** (`/dashboard/pilot/locked-jobs`): Figma Main `808:18477` — title/notice chrome, locked cards, live countdown, site color tokens

---

## [0.27.35] — 2026-08-11

### Changed

- **Pilot Mission Marketplace UI** (`/dashboard/pilot/jobs`): Figma Main `808:17880` — header/toolbar, six filter pills, mission card hierarchy, site color tokens
- Marketplace filters: LOCATION query param, DEADLINE client sort/filter; GRADE/DISTANCE deferred with note panels

---

## [0.27.34] — 2026-08-10

### Added

- **Pilot membership Instructor add-on** (Figma `1160:4705`): $199.99/year, A-4+ gate, demo activate/cancel API, listing preview UI
- Catalog helpers + tests for instructor eligibility and genuine membership prices

### Changed

- Membership page layout aligned to Figma Main (annual, Fast Forward statuses, upgrade-difference, uniform policy, footer blocks) using site color tokens

---

## [0.27.33] — 2026-08-10

### Changed

- **Pilot dashboard Main UI** (`/dashboard/pilot`): Figma frame `808:17230` alignment — tokens, hero CTAs/icons, job chips, panel headers, reviews, activity icons (APIs unchanged)

---

## [0.27.32] — 2026-08-04

### Changed

- **Milestone 3 — Pilot unlocked:** `ACTIVE_MILESTONE = 3`; membership + earnings pilot routes moved from M4 → M3 (Stripe still deferred)

---

## [0.27.31] — 2026-08-03

### Added

- **Vercel Blob** for uploads when `BLOB_READ_WRITE_TOKEN` is set:
  - Public: certificate artwork, wings, shop, CMS
  - Private: support attachments, verification docs, delivery files, issued certificate PDFs
  - Local `/public` or `/storage` fallback without the token

---

## [0.27.30] — 2026-08-03

### Fixed

- Certificate Studio image upload: send JSON/base64 instead of multipart FormData so Next.js 16 + Turbopack no longer returns a false “Server action not found” / Upload failed on create

---

## [0.27.29] — 2026-08-03

### Added

- Honorary grades **A-7–A-10** (Senior Captain → Commodore): seeded membership plans with A-6 marketplace visibility, **no fee**, excluded from Fast Forward
- Super Admin–only assignment of A-7–A-10 from pilot profile grade picker
- Captain’s Club includes A-6–A-10; new sorts: member number, last name A–Z/Z–A, wing type awarded

### Changed

- Documented client-confirmed A-7–A-10 rules in IMPLEMENTATION_CONTEXT

---

## [0.27.28] — 2026-07-30

### Added

- Platform **RAS member numbers** on `User` (6 digits, starting at `001000`) for pilots and clients; assigned on register and backfilled for existing accounts
- Certificate issue uses platform member number (not free-text license / name)

### Changed

- Replaced all six fillable certificate background PNGs with latest client artwork
- Overlay defaults: certificate number digits aligned after printed labels; wings member line is `######  MM/DD/YY`
- Issued certificates audit trail moved above Manual issue and always renders when engine data loads
- Certificate studio is a single fullscreen placement workspace (upload + fields + details + canvas)
- Default cert-number placements nudged after printed labels (recreational / promotion / wings); stale saved coords auto-migrated
- Issued list UI strengthened (count badge, clearer rows); audit trail always shows RAS member # when available

### Fixed

- Certificate builder: saved overlay positions were wiped on every Certificates page load (canonical ensure no longer clears `overlayPositionsJson` / artwork)
- Member overlay no longer prefixes `#` or falls back to lengthy license strings / names
- Certificate number overlay uses zero-padded 6-digit sequence (label stays on artwork)
- PDF download resolves platform member # (and repairs stored value) when an old issue saved a name/license
- Issue flow refuses to store non-numeric member identifiers on `PilotCertificate.licenseNumber`

### Changed

- Certificate builder UX: step guide, field presets, nudge pad, quick align, A+/A− size, keyboard arrows, advanced numbers collapsed

---

## [0.27.27] — 2026-07-29

### Added

- Admin pilot profile: manual **Set grade** control (A-1–A-6 promote/demote or enroll if no membership)
- `POST /api/admin/pilots/[id]/grade` for admin grade override
- A-7–A-10 listed as disabled invitation-only options in the grade picker

### Fixed

- Certificate builder overlay: certificate number field renders digits only (background already has “CERTIFICATE NO.”)
- Badge rarity order: Basic Silver = Rare, Basic Gold = Epic (Common → Mythic progression)

---

## [0.27.26] — 2026-07-28

### Fixed

- Admin Achievements: rarity is persisted on `WingDefinition` and round-trips on create/edit/filter (Common/Uncommon no longer collapse)
- Create wing respects Active checkbox; removed non-functional “Visible on profile” duplicate
- Icon style selector wired to save; Rarest metric uses stored rarity tier

### Changed

- Default six wings seed/update with explicit rarity values

---

## [0.27.25] — 2026-07-28

### Added

- Admin Job Approval: status tabs for All / Awaiting review / Approved / Rejected
- Clickable queue stats jump to matching status filter; URL `?status=` support
- Status badges on mission rows; Approve/Reject only on awaiting-review jobs

### Fixed

- Job queue refresh after approve/reject reloads the active status list (no broken pending-only refresh)

---

## [0.27.24] — 2026-07-28

### Fixed

- Admin client profiles: draft ClientProfile is auto-created for client accounts missing onboarding, so every client gets the same full profile UI
- Legacy `/dashboard/admin/clients` redirects to Fleet & Personnel client roster

---

## [0.27.23] — 2026-07-27

### Added

- Admin client profile: preferences editing, suspend/reactivate login, jobs/bookings/disputes/messages/reviews sections, and ops deep-links
- Client member stats: jobs, bookings, messages, open disputes, reviews

### Changed

- Member profile layout matches Fleet & Personnel ops look (warm hero, bracket panels, gold accent stats)

---

## [0.27.22] — 2026-07-27

### Added

- Unified Fleet & Personnel action: **Open profile** for all members (pilots and clients)
- Full **client profile** page with inline edit (contact, company, phone, billing, status)
- Pilot profile: assign **wings & badges** inline; links to certificates and badge catalog
- Client roster filter (`?role=client`) and **All clients** directory filter

### Changed

- Roster no longer mixes PROFILE / VIEW / EDIT — all management happens on the profile page
- Account modal renamed to **Account settings** (email, login status, moderation)

---

## [0.27.21] — 2026-07-27

### Added

- Admin pilot profile page on Fleet & Personnel: full read view, inline edit, approve/reject, commission link
- Pilot roster mode (`?role=pilot`): updated copy, PROFILE action, back-navigation to pilot list

### Changed

- Users with edit permission can use roster EDIT (not Super Admin only)
- Pilot profile API supports license, location, rates, bio, and service radius updates

---

## [0.27.20] — 2026-07-27

### Changed

- Platform Settings “See All Pilots” opens Fleet & Personnel (`/dashboard/admin/users?role=pilot`) with pilot filter and VIEW profile links
- Legacy `/dashboard/admin/pilots` redirects to the personnel directory; ops dashboard pilot approvals link to member profiles

---

## [0.27.19] — 2026-07-27

### Added

- Admin Platform Settings: editable default commission, all six grade rates (A-1–A-6), and manage rules
- Per-grade commission rates apply to pilot payouts (after per-pilot override)

### Changed

- Legacy A-4+ commission row migrates to A-4; missing A-5/A-6 rows backfilled on load
- Subscriptions portal links to Platform Settings for commission editing

---

## [0.27.18] — 2026-07-27

### Fixed

- Certificate PDF: externalize `pdfkit` for Next.js and stop using built-in Helvetica (fixes missing `Helvetica.afm` on download)

---

## [0.27.17] — 2026-07-27

### Fixed

- Certificate PDF download: pass image `format` to PDFKit when background is a Buffer (fixes Vercel/production downloads)
- Background loader tries multiple app URLs; API returns the real error message instead of a generic failure

---

## [0.27.16] — 2026-07-27

### Fixed

- Certificate PDF downloads use the exact template artwork (not a generic text layout)
- Assigned pilot appears immediately in Issued certificates with name and email
- Manual issue preview reflects the selected pilot before PDF generation

---

## [0.27.15] — 2026-07-27

### Fixed

- Admin badges: swapped **Common** / **Uncommon** titles for Recreational Aviator Gold and Remote Aviation Crew Silver (icons unchanged)
- Certificate manual issue: template-aware fields (member #, award/issue date, grade) per certificate layout
- Issued certificates list always visible with empty state; pilot name/email shown on each row; instant update after issue
- PDF download always renders the **exact fillable template** (background PNG + overlays), including on Vercel; no generic fallback when a template exists
- Manual issue preview shows selected pilot on the certificate before issuing

---

### Added

- Public `/jobs` and `/jobs/[id]` pages with Google Jobs `JobPosting` JSON-LD for approved open missions
- Uniform shop eligibility: min grade, exact grade (epaulettes), and required wing code
- Admin Fleet & Personnel edit modal: email, account status, profile fields, moderation note, pending_review holds
- Admin member detail view (`/dashboard/admin/users/[id]`) for pilots and clients
- Pricing/membership cards use new grade icons (`pricing-rank-a1`–`a6`)

### Changed

- Membership pricing copy: annual recurring (not monthly) in admin stats and plan cards
- Client profile status includes `pending_review` for ToS holds
- Fleet & Personnel roster shows pilots/clients only (management users excluded)

### Schema

- `User.moderationNote`
- `UniformProduct.minTierCode`, `exactTierCode`, `requiredWingCode` (v40)

---

## [0.27.13] — 2026-07-23

### Added

- Client certificate fonts embedded (Engravers MT, Harrowgate, Colchester) for preview + PDF
- Certificate auto-issue rules (grade A-1–A-5, Captain A-6, recreational/aviator wings, senior/master perfect contracts)
- Builder: field checklist, named font picker, assign-mode selector
- `evaluatePilotAwards()` runs wings then certificates on status changes

### Changed

- Canonical templates reduced to six fillable RAS forms (examples no longer seeded as active)
- Overlay fonts use named client faces instead of generic blackletter/serif/sans roles
- Member number on wings certificates uses pilot license number
- Builder preview matches issued PDF (shared layout/fonts/scale; no legacy text canvas)
- Editor slimmed: removed PDF body-template UI; save persists effective overlay fields
- Overlay overrides are authoritative (unchecked fields no longer appear on PDF)

### Schema

- `CertificateTemplate.autoRule`, `ruleParam`, `threshold` (v39)

---

## [0.27.12] — 2026-07-22

### Added

- Uniform shop product gallery: up to 6 images per product with admin upload API
- Variable products: size, color, SKU, price, and stock per variant in admin modal
- Pilot shop image gallery thumbnails and size/color selectors on multi-variant products

### Changed

- Admin product create/update sends `imageUrls` and full `variants` array in one request
- `UniformProductImage` model (schema v38) stores ordered gallery images per product

---

## [0.27.11] — 2026-07-22

### Added

- All 10 client certificate PNGs (6 fillable issuable + 4 reference examples)
- Professional overlay editor: center H/V, font size, align, max width, font style
- Snap-to-center guides when dragging fields on certificate artwork

### Changed

- Fillable templates use official `-fillable.png` artwork from client folder
- Example certificates shown as inactive reference templates in admin grid

---

## [0.27.10] — 2026-07-22

### Added

- Certificate builder: drag name, grade, date, and other overlay fields to align with PNG artwork
- Saved overlay positions apply to live preview and issued PDFs

---

## [0.27.9] — 2026-07-22

### Added

- Certificate builder: upload custom PNG/JPEG/WebP artwork and create custom certificate templates
- Admin certificate cards show thumbnail previews of the official RAS fillable PNGs
- Auto-seed/upsert of all six client-provided certificate templates on Certificates page load

### Changed

- Certificate builder restyled for PNG-based artwork preview (paper frame + wider modal)
- “NEW CUSTOM CERTIFICATE” CTA for creating uploaded/custom templates

---

## [0.1.0] — 2026-06-01

### Summary

Initial project control documentation and planning foundation for Drone Pilot Marketplace.

### Added

- Created initial project control documentation (`/docs`)
- Defined MVP scope (`MVP_SCOPE.md`)
- Defined module development workflow (`MODULE_WORKFLOW.md`)
- Defined roles and permissions (`USER_ROLES_PERMISSIONS.md`)
- Defined first sitemap (`SITEMAP.md`)
- Defined first data model overview (`DATA_MODEL_OVERVIEW.md`)
- Defined Sprint 1 foundation plan (`SPRINT_01_FOUNDATION.md`)
- Master build control table with modules M01–M20 (`BUILD_CONTROL.md`)
- Architecture decision records (`DECISIONS.md`)
- Root `README.md` with project overview

### Notes

- No application code, database schema, or marketplace features in this release
- Next step: Next.js project foundation setup (Sprint 1 implementation phase)

---

## [0.2.0] — 2026-06-01

### Added

- Next.js 16 (App Router) + TypeScript + Tailwind CSS v4
- Aviation-inspired design tokens (black, white, gold) in `src/app/globals.css`
- Marketing layout and pages: home, for-clients, for-pilots, pricing, how-it-works, about, contact
- Auth shells: login, register, waitlist
- Role-separated dashboard shells: pilot, client, admin (all sitemap routes)
- Shared components: `MarketingHeader`, `MarketingFooter`, `DashboardShell`, `Button`, etc.
- Navigation config in `src/lib/navigation/`
- Auth route planning: `src/lib/auth/config.ts`, `docs/AUTH_PLANNING.md`
- Placeholder middleware for dashboard routes (`src/middleware.ts`)
- ADR-007: Auth.js planned for M02

### Notes

- Dashboard routes are preview-accessible (no auth enforcement until M02)
- No database, marketplace logic, or payments

---

## [0.3.0] — 2026-06-02

### Added

- **M02 Authentication & User Roles**
  - Auth.js v5 (Credentials provider, JWT sessions)
  - Prisma `User` model + SQLite (dev) with seed accounts
  - Register API (`POST /api/auth/register`) — client/pilot only
  - Login and register forms
  - Role-based middleware (`auth.config.ts` + edge-safe middleware)
  - Dashboard protection: pilot / client / admin paths
  - Super-admin-only admin routes (users, settings, subscriptions, achievements)
  - Session provider + dashboard sign-out menu
  - `docs/AUTH_PLANNING.md` updated; ADR-007 accepted, ADR-008 added

### Demo accounts (after `npm run db:seed`)

| Email | Role | Password |
|-------|------|----------|
| `client@dronepilot.local` | client | `Demo123!` |
| `pilot@dronepilot.local` | pilot | `Demo123!` |
| `moderator@dronepilot.local` | moderator | `Demo123!` |
| `admin@dronepilot.local` | super_admin | `Demo123!` |

---

## [0.4.0] — 2026-06-02

### Added

- **M03 Pilot Onboarding**
  - `PilotProfile` model (Prisma)
  - `/dashboard/pilot/onboarding` — profile + compliance checklist
  - `/dashboard/pilot/profile` — edit after onboarding
  - `GET/POST/PATCH /api/pilot/profile`
  - Onboarding gate for incomplete pilots
  - New pilot registration → onboarding redirect
  - Pilot dashboard profile status summary
  - Seed: demo pilot profile pre-approved

### Docs

- `docs/M03_PILOT_ONBOARDING.md`

---

## [0.5.0] — 2026-06-02

### Added

- **M04 Client Onboarding**
  - `ClientProfile` model (Prisma)
  - `/dashboard/client/onboarding` — contact, company, billing
  - `/dashboard/client/profile` — edit after onboarding
  - `GET/POST/PATCH /api/client/profile`
  - Onboarding gate for incomplete clients
  - New client registration → client onboarding redirect
  - Client dashboard account summary
  - Seed: demo client profile pre-completed
  - Prisma stale-client check includes `clientProfile`

### Docs

- `docs/M04_CLIENT_ONBOARDING.md`

---

## [0.6.0] — 2026-06-02

### Added

- **M06 Client Job Posting**
  - `Job` model linked to `ClientProfile`
  - Post job form, my jobs list, job detail/edit
  - Draft save and submit for approval (`pending_approval`)
  - Client APIs: jobs CRUD + submit
  - Dashboard quick links and recent jobs

### Docs

- `docs/M06_CLIENT_JOB_POSTING.md`

---

## [0.7.0] — 2026-06-02

### Added

- **M07 Job Approval System**
  - Admin job queue with filters (pending, open, rejected, all)
  - Job review page with approve / reject actions
  - Approve → status `open` + audit fields
  - Reject → `rejected` + required reason for client
  - Admin APIs under `/api/admin/jobs`
  - Admin dashboard pending count
  - Seed: demo pending job for moderation testing

### Docs

- `docs/M07_JOB_APPROVAL.md`

---

## [0.8.0] — 2026-06-02

### Added

- **M08 Pilot Bidding / Applications**
  - `JobApplication` model with unique pilot+job constraint
  - Pilots browse jobs with status `open` only
  - Submit bid: proposed amount, optional message and delivery date
  - First bid moves job to `in_bidding`
  - Pilot pages: Find Jobs, job detail, My Applications
  - APIs: `/api/pilot/jobs`, `/api/pilot/jobs/[id]/applications`, `/api/pilot/applications`
  - Gate: approved pilot profile required
  - Seed: demo `open` job for local bidding tests

### Docs

- `docs/M08_PILOT_BIDDING.md`

---

## [0.9.0] — 2026-06-02

### Added

- **M09 Booking Workflow**
  - `Booking` model (one per job, linked to accepted application)
  - Client review offers at `/dashboard/client/jobs/[id]/offers`
  - Accept bid → booking `pending`, job `assigned`, other bids rejected
  - Client and pilot booking lists and detail pages
  - Status transitions: pending → confirmed → in_progress → completed (job `closed`)
  - Cancel from client or pilot where allowed
  - APIs for offers, accept, bookings, status PATCH
  - Seed: demo pilot bid on open job for accept flow testing

### Docs

- `docs/M09_BOOKING_WORKFLOW.md`

---

## [0.10.0] — 2026-06-02

### Added

- **M10 Reviews & Ratings**
  - `Review` model with unique author per booking
  - Client reviews pilot; pilot reviews client on completed bookings
  - Star rating (1–5) and optional comment validation
  - Review forms on booking detail pages
  - Client and pilot Reviews list pages
  - APIs: `/api/client/reviews`, `/api/pilot/reviews`, booking review POST/GET

### Docs

- `docs/M10_REVIEWS_RATINGS.md`

---

## [0.11.0] — 2026-06-02

### Added

- **M11 Pilot Subscriptions**
  - `SubscriptionPlan` and `PilotSubscription` models
  - Basic ($29) and Pro ($79) plans seeded
  - Pilot subscription page: view plan, enroll, cancel
  - APIs: plans list, current subscription, POST enroll, DELETE cancel
  - Demo pilot seeded with active Basic subscription (30-day period)
  - Phase 1: no payment gateway — local enrollment only

### Docs

- `docs/M11_PILOT_SUBSCRIPTIONS.md`

---

## [0.12.0] — 2026-06-02

### Added

- **M12 Commission System**
  - `Payment` and `Commission` models
  - Auto-record payment + 10% commission when booking completes
  - Client and pilot payment history pages
  - Payment breakdown on completed booking detail
  - APIs for payment lists and per-booking payment

### Docs

- `docs/M12_COMMISSION_SYSTEM.md`

---

## [0.13.0] — 2026-06-02

### Added

- **M16 Notifications / Emails**
  - `Notification` model and in-app notification bell on all dashboards
  - Triggers: welcome, job submit/approve/reject, bids, booking lifecycle, reviews
  - Dev email logging to server console (`[email]` prefix)
  - APIs: list, mark read, mark all read

### Docs

- `docs/M16_NOTIFICATIONS.md`

---

## [0.14.0] — 2026-06-02

### Added

- **M05 Pilot Profiles (public)**
  - Public directory at `/pilots` and profile pages at `/pilots/[id]`
  - Shows services, rates, location, review average and recent reviews
  - Pilot `isPublic` toggle on profile editor (approved pilots only)
  - Marketing nav link: Find Pilots
  - License details excluded from public views

### Docs

- `docs/M05_PILOT_PROFILES.md`

---

## [0.15.0] — 2026-06-02

### Added

- **M17 Public Marketing Pages**
  - Full content for For Clients, For Pilots, How It Works, About, Contact
  - Pricing page with live pilot plans and client commission overview
  - Shared marketing components (features, steps, CTAs)
  - Home page CTAs updated (Find pilots, For clients)
  - Contact form UI (Phase 1 — no backend mailer)

### Docs

- `docs/M17_MARKETING_PAGES.md`

---

## [0.16.0] — 2026-06-02

### Added

- **M13 Admin Dashboard**
  - Overview stats on admin home (pending jobs/pilots, bookings, commission)
  - Pilot approval queue (approve/reject `pending_review`)
  - Client, application, booking, payment, and review moderation UIs
  - Admin booking status updates (support lifecycle)
  - Super Admin: users table, subscriptions overview, settings summary
  - Admin APIs under `/api/admin/*` (stats, pilots, clients, bookings, reviews, etc.)

### Docs

- `docs/M13_ADMIN_DASHBOARD.md`

---

## [0.17.0] — 2026-06-02

### Added

- **M14 Verification System**
  - `Verification` model (license, insurance, identity, other)
  - Pilot submit/list on Certificates page (document link or reference)
  - Admin verification queue with approve/reject + reason
  - Verified badges on public pilot profiles
  - Seed: pending insurance + approved license for demo pilot
  - Admin dashboard pending verifications stat

### Docs

- `docs/M14_VERIFICATION_SYSTEM.md`

---

## [0.27.1] — 2026-07-15

### Changed

- **Global dashboard visual consistency pass** — dashboards inherit marketing brand tokens
  - `--dashboard-card-border` → marketing gold-subtle
  - Shared `--brand-*` aliases + form/table/badge/button unification in `dashboard-theme.css`
  - Hardcoded cream borders in dashboard CSS modules replaced with tokens
  - Status badges / filter pills aligned (no SaaS blue)

### Docs

- `docs/dashboard-implementation-log.md` — Global Dashboard Visual Consistency Pass
- `docs/BUILD_CONTROL.md` — M330–M332

---

## [0.27.0] — 2026-07-15

### Added

- **Milestone 2 completion — Admin & Moderator**
  - `ModeratorPermissionAuditLog` append-only history on Super Admin permission saves
  - Staff Permissions polish: Admin + Moderator list, toggle switches, Add Admin/Moderator modal styles
  - Seed/management user: `ops@dronepilot.local` Admin role alongside Super Admin + Moderator

### Changed

- Shop / certificate / badge admin KPIs return real zeros (no fake empty-state numbers)
- Dispute center stats no longer invent avg resolution / satisfaction when data is missing
- Removed dead `moderator-permissions-store.ts`
- Docs: `PLATFORM_MILESTONE_PLAN` + `FUNCTIONALITY_WIRING_PLAN` admin modules marked WIRED
- Milestone 2 status → `complete` (active milestone remains 2 until Pilot unlock)

### Docs

- `docs/PLATFORM_MILESTONE_PLAN.md`
- `docs/FUNCTIONALITY_WIRING_PLAN.md`

---

## [0.26.1] — 2026-07-10

### Added

- **Waitlist CAPTCHA** — Cloudflare Turnstile on `/launch`, `/waitlist`, and standalone waitlist landing
  - Server verification on `POST /api/waitlist` when `TURNSTILE_SECRET_KEY` is set
  - Env: `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`

---

## [0.26.0] — 2026-06-03

### Added

- **M27 Pilot membership tiers (A-1 – A-6)**
  - Replaces Basic/Pro as active marketplace membership (legacy plans deactivated)
  - Tier-based job visibility delay from `job.approvedAt`
  - A-1 view-only after 48h; A-2+ can bid after their delay; A-6 immediate
  - Instructor eligibility on A-4+
  - Central `src/lib/membership/membership.ts` + 11 unit tests
  - Updated pilot subscription UI, jobs list, admin pilots/subscriptions, pricing page

### Docs

- `docs/M27_PILOT_MEMBERSHIP_TIERS.md`

---

## [0.25.0] — 2026-06-02

### Added

- **M26 Uniform Shop (Priority 7)**
  - Product catalog with variants (SKU, price, stock)
  - Pilot cart, checkout, shipping, order history
  - Separate shop `paymentStatus` and order fulfillment status
  - Demo internal pay (no Stripe); admin catalog (Super Admin) and order management (Moderator+)
  - Seeded polo, jacket, and cap products

### Docs

- `docs/M26_UNIFORM_SHOP.md`

---

## [0.24.0] — 2026-06-02

### Added

- **M15 Digital Wings (Priority 6)**
  - `WingDefinition` and `PilotWing` models with eight seeded wings
  - Auto-assign on booking complete, verification approve, certificate issue, pilot approve, 5★ review
  - Super Admin: define wings, toggle active, manual award, recent awards audit
  - Pilot Digital Wings page; badges on public pilot profiles
  - Notification type `wing_earned`

### Docs

- `docs/M15_DIGITAL_WINGS.md`

---

## [0.23.0] — 2026-06-02

### Added

- **M25 Dashboard Completion (Priority 5)**
  - Client and pilot settings: account info, password change, notifications
  - Pilot public profile visibility toggle on settings
  - `GET /api/account`, `POST /api/account/password`
  - Admin overview: active disputes card and quick links
  - Admin Achievements hub (certificates + M15 roadmap); pilot Digital Wings hub

### Docs

- `docs/M25_DASHBOARD_COMPLETION.md`

---

## [0.22.0] — 2026-06-02

### Added

- **M24 Verification File Uploads (Priority 4)**
  - PDF, JPEG, PNG, WebP uploads (max 5 MB) to `storage/verifications/`
  - Multipart submit on `POST /api/pilot/verifications`; JSON link fallback retained
  - Authenticated document download for pilot owner and admin reviewers
  - Pilot and admin UI: file upload, view uploaded document
  - Notification types: `verification_approved`, `verification_rejected`

### Docs

- `docs/M24_VERIFICATION_UPLOADS.md`

---

## [0.21.0] — 2026-06-02

### Added

- **M23 Dispute Resolution (Priority 3)**
  - `Dispute` and `DisputeEntry` models (one dispute per booking)
  - Client/pilot open dispute on confirmed, in-progress, or completed bookings
  - Timeline entries: notes, evidence (URL), comments
  - Moderator review workflow (`open` → `under_review`)
  - Super Admin resolution: full payout, partial payout, refund (internal payment adjustment)
  - Booking detail dispute section; admin queue and detail pages
  - In-app notifications on dispute updates

### Docs

- `docs/M23_DISPUTE_RESOLUTION.md`

---

## [0.20.0] — 2026-06-02

### Added

- **M22 Certificate System (Priority 2)**
  - Certificate templates with placeholder body text
  - Admin issue flow generates PDF (pdfkit) and stores under `storage/certificates/`
  - Unique certificate numbers `DPM-YYYY-######`
  - Pilot certificates page with PDF download
  - Admin certificates page (templates + issue + audit)
  - Pilot nav split: Verifications, Certificates, Digital Wings
  - Seed: Platform Verified Pilot cert for demo pilot

### Docs

- `docs/M22_CERTIFICATE_SYSTEM.md`

---

## [0.19.0] — 2026-06-02

### Added

- **M21 Messaging System (Priority 1)**
  - Conversation threads per job application (job, bid, optional booking link)
  - Clients start chats after receiving a pilot bid; pilots reply only
  - Unread counts + nav badge + in-app notifications (`message_received`)
  - Client, pilot, and admin (read-only) messaging pages and APIs

### Docs

- `docs/M21_MESSAGING.md`
- `docs/DEVELOPMENT_ROADMAP.md` updated

---

## [0.18.0] — 2026-06-02

### Added

- **M18 Waitlist / Launch Funnel**
  - `WaitlistEntry` model with role interest and region
  - Public `/waitlist` form and `POST /api/waitlist`
  - Admin waitlist table with role filters
  - Welcome email via dev console log on new signup
  - Register links pre-select role from waitlist success
  - Seed waitlist entries + admin dashboard subscriber count

### Docs

- `docs/M18_WAITLIST.md`

---

## [Unreleased]

### Changed

- Ops dashboard **Platform Growth** chart: hover/click weeks for tooltips, toggle series via legend, clickable week labels (same visual design).
- Ops dashboard **System Integrity**: was static preview copy; now live DB probe latency, operational error rate (cancelled bookings + open disputes / 30-day activity), dynamic status subtitle + strip. Metrics are clickable for detail.
- **Badges & Wings** (client Milestone 2 review): silver before gold — Remote Aviation Crew (Silver) then Recreational Aviator (Gold); Basic Silver then Basic Gold. Senior copy: 500 hours OR five perfect-rating contracts. Master copy: 1,000 hours OR ten perfect-rating contracts.

### Fixed

- Admin **CMS** article/resource management pages (`/dashboard/admin/cms/articles*`, `/dashboard/admin/cms/resources*`) were hard-gated to `super_admin` only, contradicting the CMS overview page, the CMS APIs, the sidebar nav, and the `cmsArticles`/`cmsResources` permission modules. Admins/moderators with CMS access saw the CMS section and "Manage" buttons but were bounced to the dashboard on click. Now gated by the permission map (via `ModeratorRouteGuard`) like the rest of the admin surface.
- Admin **Subscriptions** edit/features popups: layout broken by unscoped hero button flex + whole-dialog scroll. Now body-portal, sticky head/foot, scrollable body; theme modal selectors tightened; regression tests added.

### Verified (Phase 2 — Admin / Moderator / Super Admin)

- Ran a live role-based smoke test (`scripts/phase2-smoke.mjs`) authenticating as `super_admin`, `admin`, and `moderator` against all 27 admin pages and 31 admin GET APIs.
- All pages render and all data APIs return 200 for the appropriate roles. Remaining non-200s are correct-by-design: `permissions` + `configuration`/`regions` are Super-Admin-only (the "full" preset disables the `configuration` module and the nav hides those items); `reviews` is an intentionally removed route with no nav link; `management-users` GET is 405 (POST-only route).
- Mutation guards verified: admin/moderator receive 403 from Super-Admin-only endpoints; permission enforcement (`requireAdminPermission` / `requireAdminModuleView`) is active on admin routes.

### Added

- **Client certificate PNG templates** (Milestone 2 review): six official RAS fillable certificates under `public/certificates/` (Promotion A-1–A-5, Captain Promotion, Recreational Pilot Wings, Aviator Wings, Senior, Master). `CertificateTemplate` now has `backgroundImageUrl` + `layoutKey`; admin live preview overlays name/grade/date/number on the PNG; issued PDFs draw the same artwork via PDFKit. Promotion/Captain issue requires a grade/rank field (`awardGrade` on `PilotCertificate`). Staff-designed defaults retired (inactive). Schema version 36.
- **Custom Pilot Rates** (Configuration → Fees & Commission) is now a working per-pilot commission override, replacing the static James-Sterling preview. Super Admins can search real pilots (name/email) via a live dropdown, toggle Manual Override, set a custom commission rate (%), reason, and effective date, and save. Overrides persist on `PilotProfile` (`commissionOverride*` fields) and are applied at payout via `getEffectiveCommissionRateForPilot` in `recordPaymentForCompletedBooking` (override → else persisted platform default → else 15%). New lib `src/lib/admin/pilot-rates.ts` + `GET/PATCH /api/admin/configuration/pilot-rates` (view-gated search/detail, `manageSettings`-gated save) + `AdminCustomPilotRates` client component. (Schema version 35.)
- CMS **media uploads**: article featured images and resource featured images / downloadable files can now be uploaded directly from the editors (PNG/JPEG/WebP/GIF/SVG for images, plus PDF for resource files). Files are stored under `public/cms/` and served as static assets. New `POST /api/admin/cms/upload` (permission-gated by `cmsArticles`/`cmsResources` create/edit) + shared `AdminCmsMediaField` control with inline preview. Mirrors the existing wing image upload pattern. Replaces the URL-only "upload storage pending" fields.
- Uniform Shop **All Orders** page (`/dashboard/admin/shop/orders`): full order history with status-count filter tabs, per-order item breakdown/totals, and inline status + payment updates (gated by `shop.updateOrderStatus`). Replaces the dead "VIEW ALL" button, which now links here.
- Badge/Wing **manual assignment note** is now persisted with the award (stored in `PilotWing.metadata`) instead of being preview-only.
- Badges & Wings **award condition catalog** (membership grade, active membership, bids count, average rating, verification counts, certificate template slug, etc.) with typed create/edit UI; engine + membership/bid hooks; certificate template slug guidance for wing rules.
- Uniform Shop product create/edit **WooCommerce-style** editor (title, description, Product data tabs, Publish / image / category sidebar).
- Reports & Analytics interactivity (stat select, chart hover/legend toggle, category select, expandable segmentation) without redesigning the page chrome.

### Planned
- M18 Waitlist backend
- M20 Launch prep

