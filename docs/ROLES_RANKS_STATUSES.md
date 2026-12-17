# Roles, ranks, and account statuses

Glossary for Super Admin / ops.

## 1. Auth roles (`User.role`)

| Value | Who | Permissions |
|-------|-----|-------------|
| `client` | Hiring customers | Client dashboard |
| `pilot` | Operators | Pilot dashboard |
| `moderator` | Staff / org-appointed leaders | Admin dashboard (module permissions) |
| `admin` | Ops admin / org-appointed leaders | Full admin (non–super-admin) |
| `super_admin` | Platform owner | Full admin + create/delete/change staff roles |

Registration only creates `client` or `pilot` (M02). Pure staff can still be invited by Super Admin.

When a pilot receives an organizational appointment that requires Moderator or Admin access, login role is elevated while the **pilot profile is kept**.

## 2. Account status (`User.status`)

| Value | Meaning |
|-------|---------|
| `active` | Can sign in |
| `deactivated` | Soft-off; may reactivate within 30 days |

Not the same as profile approval status.

## 3. Pilot membership grades (ranks)

Live marketplace grades **A-1 … A-6** (Student → Captain) via `SubscriptionPlan.code` / active `PilotSubscription`.  
Honorary **A-7 … A-10** (Senior Captain → Commodore) are Super Admin invitation only.

Affects: job visibility delay, monthly proposal quotas (A-1: 3, A-2: 10, A-3: 30, A-4+: unlimited), Captain’s Club, instructor eligibility (A-4+).

## 4. Provider organizational roles (real appointments)

**Source of truth:** client provider-role comment (see `docs/CLIENT_CONFIRM_PROVIDER_ROLES.md`).

**Roles ≠ grades:** Role = Pilot / Instructor / org officer / Client. Grade = A-1–A-10 on marketplace pilots only.

Stored on `PilotOrgAppointment`. Assigned from **Admin → Users → member profile → Organizational roles**.

Elevated appointments (Moderator/Admin access) are **platform officers**: staff profile in admin (org roles only), admin/moderator dashboard login, not the marketplace pilot dashboard.

### Basic product roles (not org appointments)

| Role | How obtained |
|------|----------------|
| Pilot | Default signup (A-1–A-6 unless appointed/upgraded otherwise) |
| Instructor | Instructor add-on purchase (A-4–A-6) |

### Leadership

| Role | Assigned by | Access |
|------|-------------|--------|
| Flight Commander | Super Admin | Moderator |
| Flight XO | Admin or Super Admin | None until promoted (FC backup, city-scoped) |
| Squadron Commander | Super Admin | Admin (+ voting) |
| Squadron XO | Admin or Super Admin | Moderator (SC backup, city-scoped) |
| Group Commander | Super Admin | Admin |
| Group XO | Admin or Super Admin | Admin |

### Staff Officers

| Role | Assigned by | Access |
|------|-------------|--------|
| Flight Staff Officer | Admin or Super Admin | None |
| Squadron Staff Officer | Admin or Super Admin | Moderator |
| Group Staff Officer | Admin or Super Admin | Moderator |
| Wing Staff Officer | Super Admin | Moderator |
| Headquarters Staff Officer | Super Admin | Admin |

**Do not use:** “Squadron Lead” — that was a fake display label and has been removed.

## 5. Personnel Role column

Priority for pilots:

1. Highest org appointment (if any)
2. Instructor (add-on active)
3. Membership grade title / Pilot

Clients: always **Client** (company name is profile data, not a separate role label).

## 6. Profile statuses

- **Pilot profile** `PilotProfile.status`: draft / pending / approved / rejected
- **Client profile** `ClientProfile.status`: draft / pending / approved

## 7. Super Admin process

1. **Invite staff** — create moderator/admin with password (Users / invite) when no pilot profile is needed.
2. **Appoint provider org roles** — open the pilot member profile → Organizational roles → Assign.
3. **Change staff login role** — update between Moderator and Admin for pure staff accounts.
4. **Delete staff** — Super Admin only; cannot delete self.
