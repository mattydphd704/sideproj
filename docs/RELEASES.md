# Releases: what's on dev, what's on prod

| | |
|---|---|
| **Purpose** | Keep **dev** (where every PR, change and comment round lands) separate from **prod** (what real users get), and decide on purpose what moves to prod and when. Each move to prod is a **prod push** (`prod-push1`, `prod-push2`, …), managed like a sprint: a fixed scope, a gate checklist, decisions, a deploy log and a retro note, even though we don't work in timed sprints. |
| **Started** | 2026-12-02 (TPM) |
| **Rules** | Dev keeps moving: PRs, review rounds and changes go to dev and are logged in CHANGELOG.md as usual. Nothing reaches prod except through a prod push the TPM approves. Each push lists exactly which features (MVP.md M-numbers) and changes it carries, and passes the release gate (TEST_PLAN §2.17, REL-01 to REL-11) or records each item the TPM waives for that push. |

## 1. Environment ledger
One row per feature or change. **On dev** = built and deployed to dev. **On prod** = which push carried it.

| Item | What | On dev | On prod |
|---|---|---|---|
| M1 | Getting in: Home, invite links, Join, PINs, hint, lockout, Start a group, Waiting, Declined | ✅ | prod-push1 (proposed) |
| M2 | Prod joining rule (server-enforced) | ✅ | prod-push1 (proposed) |
| M3 | Several groups per browser, switcher, Invite, People | ✅ | prod-push1 (proposed) |
| M4 | Admin protocol (no screens) | ✅ | prod-push1 (proposed) |
| M13 | Security and safety (PIN hashing, lockout, rate limits, CSRF, fail-closed secrets) | ✅ | prod-push1 (proposed) |
| M14 | Phone-first, accessible layout, light and dark | ✅ | prod-push1 (proposed) |
| G57 | Brand theme (teal, Fraunces, pill buttons) incl. review rounds P4 | ✅ | prod-push1 (proposed) |
| M5–M12 | My list, remove/restore, Everyone, My claims, fair share, off-list gifts, freshness, server-enforced privacy | ✅ Built 2026-12-02 (migration 0006); the preview screens are gone | prod-push1 (planned) |
| M15, M16 | Set-up by the creator (code at request time, add names, share); sign out; forgotten PIN (A + B) — §7 | ✅ Built 2026-12-02 (migrations 0007, 0008) | prod-push1 (planned) |
| Dev-only | Comment tool, preview screens and samples, joined-bypass and default PIN, admin error details | ✅ | **Never** |

## 2. prod-push1

**Status:** IN BUILD (2026-12-02). The TPM asked to push the MVP as defined so far, then decided (PP1-1) to **build My list, Everyone and My claims for real first**, so prod-push1 carries working lists. Not deployed.

### 2.1 Scope
Everything marked "prod-push1" in §1, **plus M5–M12 built for real** (UI_INTERACTION_MAPS §3–§6, approved by the TPM on 2026-12-02 with PP1-1). The dev preview screens and samples are replaced by the real screens and never go to prod.

### 2.2 Gate (TEST_PLAN §2.17)
| Gate | State today | Needed |
|---|---|---|
| REL-01 tests and audit | ✅ `npm run verify` PASS | — |
| REL-02 UAT sign-off | ✅ TPM, 2026-12-02: screen review done (prototype SC-20 to SC-37 and dev) | — |
| REL-03 Workers Paid ($5/mo, ADR-02) | ⏳ | TPM upgrades in the Cloudflare dashboard, or waives for push1 (PP1-2) |
| REL-04 prod secrets | ⏳ | New `PIN_PEPPER` (engineer generates; never shown) and a new prod `ADMIN_KEY` (TPM creates, AR-07) |
| REL-05 export and restore tested | ✅ 2026-12-02: dev export restored into a scratch database with `scripts/restore-data.mjs`, every table's count matches (DEV_ENVIRONMENT.md "Restore procedure") | — |
| REL-06 prod go-ahead (AR-07) | ⏳ | TPM, for this exact scope |
| REL-07 data checkpoint | ⏳ | Start prod empty (recommended) or promote dev data (PP1-4) |
| REL-08 no open comments | ✅ 2026-12-02: all 20 dev comments confirmed by the TPM, none open or waiting | — |
| REL-09 test workarounds | ✅ 2026-12-02: PR-004 Change my PIN after the MVP (B-023); PR-005 after (B-026); PR-006 Sign out built (§7.3); PR-007 and the default PIN are refused by the prod server (G47, ADM-21) | Confirm live after deploy (REL-10) |
| REL-10 prod joining rule | ✅ in code (ADM-21) | Checked live after deploy |
| REL-11 MVP complete | ✅ M1–M16 built and on dev; MVP-Q1–Q6 all decided (2026-12-02) | — |

### 2.3 Decisions (PP1-nn)
| # | Question | Recommendation | Decision |
|---|---|---|---|
| PP1-1 | Push now with a placeholder inside groups (waive REL-11 for push1), or wait until My list / Everyone / My claims are built? | Build first | **TPM, 2026-12-02: build the lists first, then push.** The MVP build plan (UI_INTERACTION_MAPS §3–§6) is approved. |
| PP1-2 | Upgrade to Workers Paid before push1 (REL-03)? | — | open |
| PP1-3 | Prod access (AR-07): prod Worker and database `giftlist-prod`; prod admin key; prod host added to this environment for live checks | — | open |
| PP1-4 | Data on prod (REL-07) | Start empty | open |
| PP1-5 | Change PIN / sign out (MVP-Q3, REL-09) | — | **TPM, 2026-12-02:** Sign out (with a "you'll need the group code and your PIN" message) and an in-app "Ask for a PIN reset" request join push1's scope; Change my PIN after. |
| PP1-6 | MVP-Q1, Q2, Q4 (archive, auto-fill, extra PIN protection) | After | **TPM, 2026-12-02: all after the MVP.** |
| PP1-7 | MVP-Q5: Getting-in set-up details (G31, G32) | Keep | **TPM, 2026-12-02:** reviewed into the §7 set-up changes (code at request time, creator adds names and shares), built. G31 and G32 stay as built. |
| PP1-8 | MVP-Q6 (B-026): testing as others | After | **TPM, 2026-12-02: after the MVP.** All MVP-Q1 to Q6 now decided. |

### 2.4 Deploy log
*(prod: empty until approved)*

**Dev, for this push's scope:** 2026-12-02 MVP lists deployed to dev (commit `92ca545`, version `9cb0123c`, migration 0006), after a database export. See DEV_ENVIRONMENT.md.

**Dev:** 2026-12-02 §7 additions (M15, M16) deployed (commit `e4cf52e`, version `2c63f495`, migrations 0007 and 0008), after a database export.
