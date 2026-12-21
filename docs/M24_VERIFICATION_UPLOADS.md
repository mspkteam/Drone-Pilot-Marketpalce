# M24 — Verification File Uploads

**Version:** 0.28.82  
**Depends on:** M14 (Verification System), M03, M13

## Overview

Pilots can upload **PDF or images** (JPEG, PNG, WebP) up to **10 MB** for verification review. Files are stored under `storage/verifications/` (gitignored). The existing **pending → approved/rejected** workflow is unchanged. External document links remain supported as a fallback.

## Data model

`Verification` additions:

| Field | Notes |
|-------|--------|
| `documentUrl` | Optional external link |
| `documentFileName` | Stored basename `{id}.{ext}` |
| `documentMimeType` | MIME for download headers |
| `originalFileName` | Pilot-facing download label |

At least one of `documentUrl` or `documentFileName` is required on submit.

## APIs

| Method | Path | Role |
|--------|------|------|
| POST | `/api/pilot/verifications/uploads` | Start a chunked file upload |
| PUT | `/api/pilot/verifications/uploads/[uploadId]/chunks/[index]` | Upload one 3 MB chunk |
| POST | `/api/pilot/verifications` | JSON `uploadId` (assembled file), JSON (link), or `multipart/form-data` (small-file fallback) |
| GET | `/api/pilot/verifications/[id]/document` | Pilot owner |
| GET | `/api/admin/verifications/[id]/document` | Moderator+ |

The dashboard uploads files in 3 MB chunks so production hosts can accept the full 10 MB limit. Each request stays under the ~4.5 MB serverless body cap. Multipart fields remain: `type`, `file`, optional `notes`, optional `documentUrl` (if no file).

## Security

- MIME allowlist + size cap server-side
- Files served only to document owner (pilot) or admin roles
Public pilot profiles show badges only — no document download.

Profile LICENSE & COMPLIANCE is read-only. Approved uploads from this catalog appear there and on the public profile:

- FAA Part 107
- FAA Aircraft Registration
- EASA C-1 / C-2 / C-3 / STS / LPC
- Insurance Certificate (optional)
- Business Registration (optional)

Government ID is two catalog slots (front + back). Pilots choose an FAA or EASA certificate path; required progress counts ID, one pilot certificate, and aircraft registration only. Additional certifications stay optional on the Verification tab.

## Smoke test

1. `npm run db:push`
2. `pilot@dronepilot.local` → **Verifications** → upload a PDF
3. `moderator@dronepilot.local` → **Verifications** → open document → approve
4. Confirm badge on public pilot profile

## Deferred

- S3 / cloud storage
- Automated virus scanning
- Expiry cron for `expired` status
