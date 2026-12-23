# Chargeback evidence log

Permanent records used to contest fraudulent chargebacks. Stripe dispute submission itself is unchanged.

## Captured events

| Event | When |
|-------|------|
| `terms_accepted` | Register checkbox, or later re-acceptance of the current Terms version |
| `login` | Successful platform sign-in |
| `membership_activity` | Pilot login while a membership is active |
| `membership_purchased` / `membership_activated` | First membership enrollment |
| `membership_upgraded` | Fast Forward or admin grade change |
| `membership_cancelled` | Pilot cancels membership |
| `membership_renewed` | Pilot re-enrolls after a prior membership period |
| `certificate_issued` | Certificate created for a pilot |
| `document_distributed` | Certificate issued and/or PDF downloaded |

## Terms acceptance

- Checkbox starts unchecked and is required.
- Stored on `User`: `termsAcceptedAt`, `termsVersion`, `termsAcceptedIp`.
- `TERMS_VERSION` is `2026-12-23`.
- IP is kept for dispute evidence and described in the Privacy Policy.

## Retention

`ChargebackEvidenceEvent` rows are append-only. If the user account is later deleted, `userId` is cleared and `emailSnapshot` remains.
