# Development Roadmap — Post-MVP Features

**Current focus:** Remaining product polish from BUILD_CONTROL P1/P2 gaps (not env/secrets).  
**Last refreshed:** 2026-12-01 (v0.28.26)

## Shipped (do not re-implement)

- Stripe Payments + Connect payouts + escrow (live; Production secrets proven)
- SMTP / branded transactional email catalog (Hostinger SMTP on Vercel)
- Messaging + attachments, certificates, disputes, verification uploads, wings, uniform shop
- M19 basics: `robots.ts`, `sitemap.ts`, metadataBase/OG, cookie consent, optional GA
- Marketplace server filters (M80), client notification prefs in DB (M68), portfolio/avatar uploads
- **M92 Job unlock notifications** — hourly cron alerts pilots when grade delay expires

## Still deferred / out of scope now

- Full M20 launch certification extras (load / formal a11y sign-off if still requested)
- Remote Rescue (M319)
- Commission buyout / Squadron Vote escalation
- Final Figma visual alignment (M320)
- Client-supplied shop product photography

---

## Priority queue

| P | Module | Status | Doc |
|---|--------|--------|-----|
| 1 | **Messaging System** | Done | `M21_MESSAGING.md` |
| 2 | Certificate System | Done | `M22_CERTIFICATE_SYSTEM.md` |
| 3 | Dispute Resolution | Done | `M23_DISPUTE_RESOLUTION.md` |
| 4 | Verification Uploads | Done | `M24_VERIFICATION_UPLOADS.md` |
| 5 | Dashboard Completion | Done | `M25_DASHBOARD_COMPLETION.md` |
| 6 | Digital Wings (M15) | Done | `M15_DIGITAL_WINGS.md` |
| 7 | Uniform Shop | Ready for Review | `M26_UNIFORM_SHOP.md` — needs real product assets |

---

## Rules

- Do not refactor working modules unless required for the active priority.
- Preserve existing marketplace flows.
- Database relations, APIs, validation, and UI for each module.
- Update `BUILD_CONTROL.md` when a priority ships.
