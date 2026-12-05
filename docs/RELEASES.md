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
| M1 | Getting in: Home, invite links, Join, PINs, hint, lockout, Start a group, Waiting, Declined | ✅ | ✅ prod-push1 (2026-12-02) |
| M2 | Prod joining rule (server-enforced) | ✅ | ✅ prod-push1 (2026-12-02) |
| M3 | Several groups per browser, switcher, Invite, People | ✅ | ✅ prod-push1 (2026-12-02) |
| M4 | Admin protocol (no screens) | ✅ | ✅ prod-push1 (2026-12-02) |
| M13 | Security and safety (PIN hashing, lockout, rate limits, CSRF, fail-closed secrets) | ✅ | ✅ prod-push1 (2026-12-02) |
| M14 | Phone-first, accessible layout, light and dark | ✅ | ✅ prod-push1 (2026-12-02) |
| G57 | Brand theme (teal, Fraunces, pill buttons) incl. review rounds P4 | ✅ | ✅ prod-push1 (2026-12-02) |
| M5–M12 | My list, remove/restore, Everyone, My claims, fair share, off-list gifts, freshness, server-enforced privacy | ✅ Built 2026-12-02 (migration 0006); the preview screens are gone | ✅ prod-push1 (2026-12-02) |
| BUG-013 | Forms don't close on an outside tap; "Discard what you typed?" check | ✅ 2026-12-02 (version `494e27ef`), verified by the TPM 2026-12-03 | ✅ prod-push2 (2026-12-03) |
| BUG-014 | Tap anywhere on someone else's item block opens its details | ✅ 2026-12-03 (version `a885713c`), verified by the TPM 2026-12-03 | ✅ prod-push2 (2026-12-03) |
| Round P5 C1–C4 | Secret items (wording, lock note, edit), small icon in the pop-up, teal item names | ✅ 2026-12-05, verified by the TPM 2026-12-05 | ✅ prod-push3 (2026-12-05) |
| Round P5 C5–C6 | Comment tool: theme switch, right-side panel | ✅ 2026-12-05 | never (dev tool) |
| M15, M16 | Set-up by the creator (code at request time, add names, share); sign out; forgotten PIN (A + B) — §7 | ✅ Built 2026-12-02 (migrations 0007, 0008) | ✅ prod-push1 (2026-12-02) |
| Dev-only | Comment tool, preview screens and samples, joined-bypass and default PIN, admin error details | ✅ | **Never** |

## 2. prod-push1

**Status:** DEPLOYED (2026-12-02, version `72cdd0ba`). Gate closed: every item ✅ except REL-03 (waived, PP1-2). Was IN BUILD (2026-12-02). The TPM asked to push the MVP as defined so far, then decided (PP1-1) to **build My list, Everyone and My claims for real first**, so prod-push1 carries working lists.

### 2.1 Scope
Everything marked "prod-push1" in §1, **plus M5–M12 built for real** (UI_INTERACTION_MAPS §3–§6, approved by the TPM on 2026-12-02 with PP1-1). The dev preview screens and samples are replaced by the real screens and never go to prod.

### 2.2 Gate (TEST_PLAN §2.17)
| Gate | State today | Needed |
|---|---|---|
| REL-01 tests and audit | ✅ `npm run verify` PASS | — |
| REL-02 UAT sign-off | ✅ TPM, 2026-12-02: screen review done (prototype SC-20 to SC-37 and dev); SC-38 to SC-43 (§7) signed off the same day | — |
| REL-03 Workers Paid ($5/mo, ADR-02) | ⚠️ **Waived for push1** by the TPM (PP1-2, 2026-12-02) | Revisit for push2 |
| REL-04 prod secrets | ✅ 2026-12-02: new `PIN_PEPPER` (generated, never shown); new prod `ADMIN_KEY` set by the TPM on the Worker and as this environment's network secret | — |
| REL-05 export and restore tested | ✅ 2026-12-02: dev export restored into a scratch database with `scripts/restore-data.mjs`, every table's count matches (DEV_ENVIRONMENT.md "Restore procedure") | — |
| REL-06 prod go-ahead (AR-07) | ✅ TPM, 2026-12-02: go ahead for prod-push1, scope = dev at commit `647a0bc` (M1–M16, Comment tool off, start empty) | — |
| REL-07 data checkpoint | ✅ TPM, 2026-12-02: start prod empty (PP1-4) | — |
| REL-08 no open comments | ✅ 2026-12-02: all 20 dev comments confirmed by the TPM, none open or waiting | — |
| REL-09 test workarounds | ✅ 2026-12-02 (Comment tool 404 live on prod): PR-004 Change my PIN after the MVP (B-023); PR-005 after (B-026); PR-006 Sign out built (§7.3); PR-007 and the default PIN are refused by the prod server (G47, ADM-21) | — |
| REL-10 prod joining rule | ✅ in code (ADM-21); ✅ live 2026-12-02 | — |
| REL-11 MVP complete | ✅ M1–M16 built and on dev; MVP-Q1–Q6 all decided (2026-12-02) | — |
| REL-12 prod config safe | ✅ 2026-12-02: `wrangler.prod.jsonc` + deploy guard + test (TEST_PLAN REL-12) | — |

### 2.3 Decisions (PP1-nn)
| # | Question | Recommendation | Decision |
|---|---|---|---|
| PP1-1 | Push now with a placeholder inside groups (waive REL-11 for push1), or wait until My list / Everyone / My claims are built? | Build first | **TPM, 2026-12-02: build the lists first, then push.** The MVP build plan (UI_INTERACTION_MAPS §3–§6) is approved. |
| PP1-2 | Upgrade to Workers Paid before push1 (REL-03)? | Upgrade | **TPM, 2026-12-02: waived for push1** (launch on Free for a small family group; accepted risks: 10 ms CPU per request, 100,000 requests a day, 7-day rollback). Revisit for push2. |
| PP1-3 | Prod access (AR-07): prod Worker and database `giftlist-prod`; prod admin key; prod host added to this environment for live checks | Use the current token | **TPM, 2026-12-02: use the current Cloudflare token** (the one this environment already injects) to create and deploy `giftlist-prod`. The prod `ADMIN_KEY` is new and separate from dev. |
| PP1-4 | Data on prod (REL-07) | Start empty | **TPM, 2026-12-02: start empty.** No dev data or dev comments are copied. The TPM creates the first real group on prod with Start a new group. |
| PP1-5 | Change PIN / sign out (MVP-Q3, REL-09) | — | **TPM, 2026-12-02:** Sign out (with a "you'll need the group code and your PIN" message) and an in-app "Ask for a PIN reset" request join push1's scope; Change my PIN after. |
| PP1-6 | MVP-Q1, Q2, Q4 (archive, auto-fill, extra PIN protection) | After | **TPM, 2026-12-02: all after the MVP.** |
| PP1-7 | MVP-Q5: Getting-in set-up details (G31, G32) | Keep | **TPM, 2026-12-02:** reviewed into the §7 set-up changes (code at request time, creator adds names and shares), built. G31 and G32 stay as built. |
| PP1-8 | MVP-Q6 (B-026): testing as others | After | **TPM, 2026-12-02: after the MVP.** All MVP-Q1 to Q6 now decided. |

### 2.4 Deploy log
**Prod, 2026-12-02 (go-ahead REL-06):**
| Step | Result |
|---|---|
| 1. D1 `giftlist-prod` created (`22d8c220-…`), migrations 0001–0008 applied | ✅ empty database |
| 2. `PIN_PEPPER` generated and uploaded with the deploy (`secret_text`; never shown, temp file deleted) | ✅ |
| 2. Prod `ADMIN_KEY`: network secret saved on this environment for the prod host | ✅ |
| 2. Prod `ADMIN_KEY` on the Worker (TPM, dashboard) | ✅ admin answers (no groups, no requests) |
| 3. Deploy `PROD_GO_AHEAD=prod-push1` (guard passed), version `72cdd0ba`, https://giftlist-prod.mcjdonovan.workers.dev | ✅ |
| 4. Live: health 200 env prod; `/` and `/j/<code>` serve the app; Comment tool 404 (REL-09); unknown API JSON 404 | ✅ |
| 4. Live: admin lists no groups or requests; a joined/default-PIN plan is refused with the G47 message and nothing is stored (no change sets) (REL-10) | ✅ |

**Prod steps, once REL-06 is ✅** (each logged here with time and result):
1. Create D1 `giftlist-prod`; put its id in `wrangler.prod.jsonc`; apply migrations 0001–0008 to it (empty database, nothing to back up).
2. Set Worker secrets on `giftlist-prod`: `PIN_PEPPER` (generated here, never shown or stored) and `ADMIN_KEY` (the TPM's new prod key; also saved as this environment's network secret for the prod host, AR-07).
3. `PROD_GO_AHEAD=prod-push1 npm run deploy:prod` (the guard refuses without REL-06 ✅).
4. Live checks (REL-09, REL-10), touching no real data: health; the Comment tool answers 404; the home page loads; `npm run admin -- --env prod groups` shows none; a joined/default-PIN plan is refused.
5. The TPM creates the first real group with Start a new group; approval goes through the usual approval card.

**Dev, for this push's scope:** 2026-12-02 MVP lists deployed to dev (commit `92ca545`, version `9cb0123c`, migration 0006), after a database export. See DEV_ENVIRONMENT.md.

**Dev:** 2026-12-02 §7 additions (M15, M16) deployed (commit `e4cf52e`, version `2c63f495`, migrations 0007 and 0008), after a database export.

### 2.4a Known issues on prod
| Bug | What | Fix planned |
|---|---|---|
| BUG-012 | No "Add a photo" on items (photos deferred, G48) | B-019, candidate for a later push |

### 2.5 Retro
- **Went well:** the gate caught every open item before deploy; the deploy guard and REL-12 make a prod deploy impossible without a recorded go-ahead; secrets were never shown or stored.
- **Watch:** Workers Free limits (PP1-2 waiver) once real use starts; revisit Workers Paid for push2.
- **Next:** dev keeps moving (B-027 PIN recovery by email/link is top of the backlog). The next prod push starts as `prod-push2` with its own scope and gate.

## 3. prod-push2

**Status:** DEPLOYED (2026-12-03, version `4066b1c3`, commit `0c22b6f`). Gate closed: every item ✅ except REL-03 (waived again, PP2-1). The TPM verified BUG-013 and BUG-014 on dev and asked to push the fixes to prod.

### 3.1 Scope
BUG-013 (forms don't close on an outside tap; "Discard what you typed?") and BUG-014 (tap anywhere on someone else's item opens its details). Screen changes only: **no migrations, no server or API changes, no data changes.** Not in scope: BUG-012 (photos, B-019), the dev test group and `scripts/seed-dev-test.mjs` (dev only).

### 3.2 Gate
| Gate | State | Needed |
|---|---|---|
| REL-01 tests and audit | ✅ `npm run verify` PASS on `0c22b6f` (11/11) | — |
| REL-02 UAT sign-off | ✅ TPM verified both fixes on dev (test group), 2026-12-03 | — |
| REL-03 Workers Paid | ⚠️ **Waived again for push2** by the TPM (PP2-1, 2026-12-03) | Revisit if more groups join |
| REL-04 prod secrets | ✅ unchanged since push1 | — |
| REL-05 export before deploy | ✅ prod exported 2026-12-03 before deploy (outside the repo, G38); no migrations pending | — |
| REL-06 prod go-ahead | ✅ TPM, 2026-12-03: "push fixes to prod" (scope §3.1) | — |
| REL-07 data checkpoint | ✅ no data or schema change | — |
| REL-08 no open comments | ✅ 2026-12-03: none open or waiting for re-check on dev | — |
| REL-09, REL-10 | ✅ server unchanged; re-checked live after deploy | — |
| REL-11 scope complete | ✅ both bugs built and verified | — |
| REL-12 prod config safe | ✅ unchanged; test passes | — |

### 3.3 Decisions (PP2-nn)
| # | Question | Decision |
|---|---|---|
| PP2-1 | REL-03: upgrade to Workers Paid for push2? | **TPM, 2026-12-03: stay on Free** (waived again; two screen fixes, no new load). |

### 3.4 Deploy log
| Step (2026-12-03) | Result |
|---|---|
| Prod database exported; `migrations list` shows none to apply | ✅ |
| `PROD_GO_AHEAD=prod-push2 npm run deploy:prod` (guard passed), version `4066b1c3` | ✅ |
| Live: health 200 env prod; Comment tool 404; the served app has the discard check and whole-block tap | ✅ |
| Live: the real group is intact (same members, nothing changed); joined/default-PIN plan still refused (REL-10) | ✅ |

### 3.5 Retro
- Small, verified-on-dev fixes went out with the full gate in one pass; the dev test group made re-checking possible without touching real data.
- Next push: BUG-012 photos (B-019, needs R2 and an access request) when the TPM is ready.

## 4. prod-push3

**Status:** DEPLOYED (2026-12-05, version `e621a3d5`, commit `af8d1a2`). Gate closed: every item ✅ except REL-03 (waiver carried, PP3-1). The TPM verified review round P5 C1–C4 on dev and asked to push them to prod.

### 4.1 Scope
Round P5 (UI_INTERACTION_MAPS §2.0e): **C1** secret-item wording ("Add secret item for {name} (only visible to you)", "Secret item for {name}", tag "Secret item"); **C2** "Only you can see this item" on secret items, and **Edit** for the giver in the pop-up (new endpoint `PATCH /api/offlist/:id`, giver only); **C3** small gift icon in the item pop-up; **C4** teal item names. **No migrations, no data changes.** Not in scope: C5–C6 (dev Comment tool, never on prod), BUG-012.

### 4.2 Gate
| Gate | State | Needed |
|---|---|---|
| REL-01 tests and audit | ✅ `npm run verify` PASS on `af8d1a2` (11/11) | — |
| REL-02 UAT sign-off | ✅ TPM confirmed C1–C4 on dev (Review changes), 2026-12-05 | — |
| REL-03 Workers Paid | ⚠️ Waiver carried from PP2-1 ("revisit if more groups join"): prod still has one group (PP3-1) | Revisit when a second group joins |
| REL-04 prod secrets | ✅ unchanged | — |
| REL-05 export before deploy | ✅ prod exported 2026-12-05 before deploy (outside the repo, G38); no migrations pending | — |
| REL-06 prod go-ahead | ✅ TPM, 2026-12-05: "push C1-C4 to prod" (scope §4.1) | — |
| REL-07 data checkpoint | ✅ no data or schema change | — |
| REL-08 no open comments | ✅ 2026-12-05: none open or waiting on dev | — |
| REL-09, REL-10 | ✅ unchanged; re-checked live after deploy | — |
| REL-11 scope complete | ✅ C1–C4 built and verified; new endpoint covered by OFF-03 (proven by breaking it) | — |
| REL-12 prod config safe | ✅ unchanged; test passes | — |

### 4.3 Decisions (PP3-nn)
| # | Question | Decision |
|---|---|---|
| PP3-1 | REL-03 for push3 | Carried from PP2-1 (TPM, 2026-12-03: stay on Free, revisit if more groups join). Prod has one group on 2026-12-05, so the condition still holds. |

### 4.4 Deploy log
| Step (2026-12-05) | Result |
|---|---|
| Prod database exported; `migrations list` shows none to apply | ✅ |
| `PROD_GO_AHEAD=prod-push3 npm run deploy:prod` (guard passed), version `e621a3d5` | ✅ |
| Live: health 200 env prod; Comment tool 404; `PATCH /api/offlist/:id` without a member answers 404; the served app has the secret-item wording and note | ✅ |
| Live: the real group is intact (same members, nothing changed); joined/default-PIN plan still refused (REL-10) | ✅ |

### 4.5 Retro
- Round P5 went from comments to prod in one day: decisions one at a time, a visual comparison for the one design choice (C4), two re-opens fixed and confirmed in place.
- Next: BUG-012 photos (B-019) when the TPM is ready; revisit Workers Paid when a second group joins.
