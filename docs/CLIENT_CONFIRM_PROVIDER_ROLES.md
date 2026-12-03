# Client confirmation — provider roles

**Status:** Implemented in product as **roles ≠ grades**; platform officers are staff-only in admin UI.

## How we read their comment

- **Pilot** = normal marketplace account (grades A-1–A-6)
- **Instructor** = pilot + purchased add-on
- **Commanders / XOs / Staff Officers** = appointed **platform officers** (Moderator/Admin access as listed)

## What we built

| Concept | Meaning |
|---------|---------|
| **Role** | Pilot, Instructor, org officer title, or Client |
| **Grade** | A-1–A-10 for marketplace pilots only (separate column) |
| **Elevated appointment** | Login → Moderator/Admin; admin member page shows staff + org roles only (no marketplace pilot blocks); no pilot dashboard |

## Optional confirm (plain)

When you appoint a Commander, XO, or Staff Officer with Moderator/Admin access, they are **staff officers** (not normal pilots for jobs) — we built it that way. Reply only if that is wrong.
