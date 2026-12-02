# Phase 6: Release gate and dev/prod tracking

## Keep dev and prod apart
Use a releases doc (`assets/releases-template.md`):
- **Environment ledger**: one row per feature or change, its state on dev, and which prod push carried it.
- Each move to prod is a **push** (`prod-push1`, …) run like a sprint: fixed scope, gate checklist, numbered decisions (PP1-1…), deploy log, short retro.
- Dev keeps moving (fixes, comment rounds); nothing reaches prod except through a push the owner approves.

## Gate checklist (adapt)
| Gate | Passes when |
|---|---|
| Tests and audit | the full check passes on the exact commit |
| UAT sign-off | the owner reviewed every screen in scope (prototype and dev) and said so; anything built after the sign-off needs its own review |
| Infrastructure | production plan/limits, secrets (separate from dev), access for the deploy, set by the owner where they're the account holder |
| Backup and restore | a database export is taken and restoring one has been tested |
| Go-ahead | the owner approved this exact scope |
| Data checkpoint | start production empty, or a reviewed promotion plan (dev review comments are never promoted) |
| No open feedback | no prototype flag or dev comment open or awaiting re-check |
| Test-only shortcuts | every dev-only workaround is removed or refused by the production server |
| Scope complete | every feature in scope is built and every open question decided |

Record each item as ✅ with evidence, ⏳ with what's needed and from whom, or waived by the owner for this push (with the date). Ask the owner the remaining decisions one at a time.

## Every deploy (dev or prod)
Export the database first when it holds real data; apply only additive migrations without a go-ahead; deploy; check health and one or two live behaviours without touching real data; log the version and checks in the environment doc.
