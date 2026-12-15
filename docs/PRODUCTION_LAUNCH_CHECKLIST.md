# Production launch checklist — storage & Stripe live

Use this when moving Remote Air Service from test/demo payments to live founding-pilot traffic.

## Cloudflare R2 (preferred object storage)

Create a Cloudflare R2 bucket and API token with Object Read & Write.

Set on **Vercel Production** (and Preview if you test uploads there):

| Variable | Required | Notes |
|----------|----------|--------|
| `R2_ACCOUNT_ID` | Yes | Cloudflare account id |
| `R2_ACCESS_KEY_ID` | Yes | R2 API token access key |
| `R2_SECRET_ACCESS_KEY` | Yes | R2 API token secret |
| `R2_BUCKET` | Yes | Bucket name |
| `R2_PUBLIC_BASE_URL` | Yes for public media | Public bucket URL or custom domain, no trailing slash |

When R2 is configured, uploads prefer R2 over Vercel Blob. Private files (deliveries, verifications, support) stay gated by app download routes. Public media (shop, CMS, avatars) needs `R2_PUBLIC_BASE_URL`.

Keep `BLOB_READ_WRITE_TOKEN` as a fallback until R2 is confirmed in production.

## Stripe live keys

After company banking is added in Stripe Connect:

1. In Stripe Dashboard, switch to **Live** mode.
2. Copy **live** secret + publishable keys (`sk_live_…`, `pk_live_…`).
3. Create a **live** webhook endpoint pointing at  
   `https://<your-domain>/api/stripe/webhook`  
   (same events as test: Checkout, Connect, PaymentIntent / charge / dispute as currently configured).
4. On Vercel **Production**, replace:
   - `STRIPE_SECRET_KEY` → `sk_live_…`
   - `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` → `pk_live_…`
   - `STRIPE_WEBHOOK_SECRET` → live webhook signing secret
5. Redeploy Production.
6. Confirm Admin → Configuration shows **STRIPE · LIVE mode**.
7. Smoke: membership checkout, job escrow hold, change-order top-up, Connect payout path, and 15% commission ledger.

Do **not** leave `sk_test_` on Production after go-live. The app logs a warning when Production still uses test keys.

## Uniform Shop shipping

Admin → Configuration → Fees & Commission → **Uniform Shop shipping** (flat USD rate). Applies to new checkouts immediately.
