# Project Handbook: How We Work

| | |
|---|---|
| **Purpose** | One place that explains how this project is run and where everything lives, so any new session (or person) can pick up exactly where we left off. |
| **Last updated** | 2026-11-21 |
| **Project** | Gift Lists: a web app for families and friends to share wish lists and coordinate gifts, with no accounts |
| **Repo** | `mattydphd704/sideproj` |
| **Current work branch** | `claude/beautiful-brown-z7s8tq` (see [BRANCHES.md](BRANCHES.md) and "Resuming in a new session" below) |
| **Dev app** | https://giftlist-dev.mcjdonovan.workers.dev, holding the **TPM's real group and list** (G38: never copied into the repo, never wiped without the TPM's go-ahead; see [DEV_ENVIRONMENT.md](DEV_ENVIRONMENT.md)) |

---

## 1. Roles

| Role | Who | Responsibilities |
|---|---|---|
| **TPM** | The project owner (user) | Sets requirements, makes decisions, approves each phase, grants every access request, reviews in the prototype, approves every admin change (plan → apply), decides what reaches prod. |
| **Engineer** | Claude | Proposes architecture, data and design; writes the docs first and the code second; tests everything; tracks bugs, decisions and changes; asks before using any new access; runs admin change sets only after the TPM has reviewed the plan. |

---

## 2. Working agreement

1. **Phase gates.** Outline → architecture → data schema → docs → TPM sign-off → code (dev/test only) → full review → prod. No phase starts until the TPM approves the one before it.
2. **Ask before access.** Any new connection, credential, network host, package or repository is an **access request (AR-nn)** in [ARCHITECTURE.md](ARCHITECTURE.md) §11, and is used only once the TPM approves. Secrets go through the secure credential form, never the chat.
3. **Dev/test first.** Everything is built and tested locally, then on Cloudflare **dev**. **Prod** needs a full review and the TPM's explicit go-ahead (AR-07, release gate REL-*). Prod has never been touched.
4. **Docs first, then code, and keep them in sync.** Requirements, wording and rules live in the docs. Code follows them, and tests prove they match (e.g. UI-13 fails if on-screen wording differs from the doc).
5. **Decisions are recorded.** Open questions get an ID (Q-, G-, L-, A-, R- numbers) with a recommendation. The TPM decides, and the decision is logged where it applies. Architecture decisions get an ADR.
6. **Plain language for the TPM.** Short tables, clear asks, one recommendation per question.
7. **Git.** Commit and push only to the current work branch. Never push to the base branch or `main`, never merge, and open a pull request only when the TPM asks ([ADR-14](DECISIONS/ADR-14.md)).
8. **Admin changes are reviewed before they happen.** Every change to groups or people goes through the admin protocol: plan, TPM review, apply ([ADMIN_PROTOCOL.md](ADMIN_PROTOCOL.md), [ADR-17](DECISIONS/ADR-17.md)).
9. **Dev is the testbed; prod waits.** The TPM tests design, flow and function on dev with real data and leaves comments. Nothing goes to prod while any comment is open, and whether dev data moves to prod is decided at checkpoint REL-07 ([DEV_REVIEW.md](DEV_REVIEW.md)).
10. **Prod joining rule (G47).** On prod, a person on a new browser joins themselves: open the link (or enter the group code), choose their name, create their own PIN. Test/beta shortcuts (adding people already joined, a default PIN, signing in as others) are dev only and are refused or removed before prod (FR-1.12, REL-09, REL-10).
11. **The MVP is the reference.** [MVP.md](MVP.md) lists exactly what ships in the first release to prod. New ideas go to the backlog as post-MVP unless the TPM adds them to the MVP (G56).

---

## 3. How a feature moves from idea to dev

```
Requirement (PROJECT_BRIEF) ─▶ Terms & fields (GLOSSARY) ─▶ Architecture / Schema
        │                                                        │
        ▼                                                        ▼
 Task map (UI_TASK_MAP) ─▶ Interaction maps + exact wording (UI_INTERACTION_MAPS)
        │
        ▼
 Build: API + screens together (G18), shadcn/ui (ADR-15)
        │
        ▼
 Tests (TEST_PLAN) ─▶ npm run verify ─▶ TEST_RESULTS.md committed
        │
        ▼
 Clickable prototype (scenarios SC-nn) ─▶ TPM flags / pass-fail ─▶ fix docs + UI together
        │                                     (repeat until "testing complete")
        ▼
 Deploy to Cloudflare dev ─▶ live checks (DEV-nn) ─▶ TPM uses it with real data,
        │                                     leaves comments (DEV_REVIEW.md) ─▶ fixes ─▶ re-check
        ▼                                     (repeat until no open comments)
 Release gate incl. REL-07 data checkpoint and REL-08 comments ─▶ prod, only with the TPM's go-ahead
```

### 3.1 The review loop with the prototype
- **The prototype** (private artifact, visible to the TPM only: https://claude.ai/artifact/MXW1Uugh9HiZn4ffTukGE7) runs the **real screens** against a pretend in-page server. Source: `src/prototype/`; rebuild with `npm run prototype`.
- **Scenarios** (SC-01 to SC-13, 12 active; SC-11 moved to backlog B-015) each state who, how they arrive, what this browser already knows, test data, expected steps and the expected outcome. All of them use one shared data set (GR-8).
- **TPM tools in the prototype:**
  - **Flag something:** tap an element; the flag records the screen and the C- wording ID.
  - **Global change:** applies to every scenario that shows the same screen, or to every screen.
  - **Works as expected / Needs changes:** "Works as expected" shows a green check; a later global fix turns it into **Re-check**.
- **Engineer's loop:** read every flag and result (the artifact's `flags` and `runs` collections) → fix the docs and code together → run all checks → republish → mark each flag **Done** with a resolution note.
- **Global rules GR-1 to GR-8** ([UI_INTERACTION_MAPS.md](UI_INTERACTION_MAPS.md) §1.00) keep every screen and scenario consistent: one flow, same layout for the same screen, consistent timing for problems, the phone's own picker for dropdowns, shared test data.
- **Feedback rounds so far** (logged in UI_INTERACTION_MAPS; the sections are in this order in the file): R1 Home, PINs, hint, dropdown (§1.6b) · R3 dark mode, one way in, PIN help, "Is that you?" (§1.6e) · R2 global workflow logic (§1.6d). §1.6c describes the prototype itself.

### 3.1a The same loop on dev: the Comment button
Once a section is on dev, the TPM uses it with real data and leaves comments with the **Comment** button, exactly like prototype flags (tap an element or the whole screen; Change / Question / Doesn't work; this screen or global). Engineer's loop: `npm run admin -- comments` → fix docs and code together → tests → deploy → resolve each with `comment.resolve` (plan → TPM review → apply) → the TPM re-checks and confirms. See [DEV_REVIEW.md](DEV_REVIEW.md).

**Every feature section follows the full loop (TPM, 2026-12-01):** task and interaction maps → TPM approval → build with tests → **clickable prototype with scenarios and flags** → dev with the Comment button → prod only after the release gate.

### 3.2 Admin work (no screens): the admin protocol
- The TPM asks in plain words ("approve Pat's request", "make a Jones Family group with Grandma and Ray"). The engineer writes a **change set**, runs **plan**, shows the steps and warnings, and runs **apply** only after the TPM says so. New groups' codes and invite links come back in the chat.
- Plan writes nothing. Apply runs exactly what was reviewed, all or nothing, once only, and is refused if anything changed since the plan. Every change set is kept in the `admin_changes` audit log.
- Command line: `npm run admin -- requests | groups | group <id> | plan <file> | apply <changeId> <planId> | changes | comments [open|recheck|all]`. Change set files stay in the session's scratchpad and are never committed (G37).
- Details: [ADMIN_PROTOCOL.md](ADMIN_PROTOCOL.md). Admin screens are backlog B-017.

### 3.3 Testing rules
- `npm run verify` runs **11 environment checks** plus every automated test, and writes [TEST_RESULTS.md](TEST_RESULTS.md):
  - **ENV-01 to ENV-05:** clean install from the lockfile, security audit, type check, build, migrations.
  - **ENV-06:** unit and API tests (Vitest).
  - **ENV-07 to ENV-09:** live local server checks.
  - **ENV-10:** browser tests (Playwright, phone and desktop).
  - **ENV-11:** prototype scenario walkthroughs.
- **The rules:**
  - Run `verify` before every code commit, and commit the regenerated TEST_RESULTS.md.
  - Never skip, disable or delete a failing test. Fix it or log it in BUGS.md.
  - Every bug fix gets a test.
  - Security-critical tests are checked against deliberate breaks (TEST_PLAN §1.2 rule 6; done for ID-09, ID-19, UI-07, ADM-01/02, ADM-11/13).
  - Tests use no real data and no internet. The TPM's real data on dev (G38) never goes into tests, fixtures, screenshots or the repo.
- **Latest:** see the top of [TEST_RESULTS.md](TEST_RESULTS.md) (the commit it was generated at is listed there).
- **Dev checks:** DEV-01, 02, 03, 05 (part) and 08 passed on the live app. DEV-04 (admin protocol) passed on 2026-12-01. **Blocked:** DEV-06 (CPU time, needs real load) and DEV-07 (nightly job, not built yet).

### 3.4 Dependencies ([ADR-13](DECISIONS/ADR-13.md))
- Exact pinned versions, committed lockfile, install with `npm ci`.
- Only versions published at least 14 days earlier, no install scripts, `npm audit` clean.
- Every new package is an access request to the TPM.

---

## 4. Document map

### 4.1 Requirements and design
| File | What it holds | Status |
|---|---|---|
| [RELEASES.md](RELEASES.md) | **Dev vs prod:** environment ledger and each prod push (prod-push1, …) with scope, gate, decisions and deploy log | Started 2026-12-02 |
| [MVP.md](MVP.md) | **What ships in the first release to prod** (M1–M14), how it's accepted (REL-11), open MVP questions, and what comes after | v1.0 |
| [PROJECT_BRIEF.md](PROJECT_BRIEF.md) | Problem, goals, roles, functional and non-functional requirements (FR-1–FR-7, NFR-1–NFR-11), success criteria, decision log Q1–Q31 | v1.3, approved |
| [GLOSSARY.md](GLOSSARY.md) | Every term (Part A), field catalogue for every table (Part B), status lifecycles (Part C), **what each viewer sees** (Part D), field decisions (Part E). G-numbers are shared across documents: G1–G17 and G34–G37 are logged here, G18–G23 in UI_TASK_MAP, G24–G33 in UI_INTERACTION_MAPS. | Rev 5 |
| [ARCHITECTURE.md](ARCHITECTURE.md) | Cloudflare Workers + D1 design, plan compatibility, key designs (identity, PINs, response shaping, claims, archive, admin), API outline, capacity and cost, **access requests AR-01–AR-09** | v1.1 |
| [DATA_SCHEMA.md](DATA_SCHEMA.md) | 14 tables as SQL, key queries, lifecycle mapping, migration history | v1.0 + migrations 0002–0005 (0005: `members.joined_via`, G42) |
| [VISUAL_DESIGN.md](VISUAL_DESIGN.md) | **Brand theme (G57):** colours for light and dark, fonts, layout; proof that no feature was lost | Approved and built |
| [REVIEW_PROCESS.md](REVIEW_PROCESS.md) | **UI and workflow review and sign-off**, end to end, with the real-time tracking at each stage (prototype flags and results, dev comments, release gate). Packaged as the reusable skill `.claude/skills/ui-review-signoff/` | In use; written up 2026-12-02 |
| [DEV_REVIEW.md](DEV_REVIEW.md) | Dev as the testbed: the comment loop (DR-1–DR-5), the prod data checkpoint (REL-07, G39), and **how to use the Comment button** on dev | Decided; comment tool built |
| [ADMIN_PROTOCOL.md](ADMIN_PROTOCOL.md) | How the admin reviews, approves and builds groups and people without screens: rules AP-1–AP-10, admin key, operations, plan, apply, audit log | v1.0 |
| [DECISIONS/](DECISIONS/README.md) | ADR-01 to ADR-17: platform, plans, stack, admin sign-in (superseded for now by ADR-17), PIN hashing, advisory fair share, refresh, auto-fill, view builder, URLs, ownership, schema conventions, dependency policy, branching, shadcn/ui, dev deploy, admin protocol | All accepted |

### 4.2 UI and workflow
| File | What it holds |
|---|---|
| [UI_TASK_MAP.md](UI_TASK_MAP.md) | 50 user tasks and system events (T-01–T-59, S-01–S-07), end-to-end and admin workflow maps, screen map, wording decisions L1–L18, gaps G18–G23. Admin tasks are now done through the admin protocol (§3.5 note). |
| [UI_INTERACTION_MAPS.md](UI_INTERACTION_MAPS.md) | **Section 1, Getting in:** global rules GR-1–GR-8, per-screen wireframes, **every on-screen text with its C- ID**, API and error handling, accessibility, open points G24–G33, review logs R1–R3, prototype scenarios, UI tests. Sections 2+ (My list, giving, delete/archive) are not mapped yet; admin has no screens for now. |
| `docs/screens/section-1/` | 21 review screenshots, regenerated by `npm run screens` |

### 4.3 Tracking
| File | What it holds |
|---|---|
| [TEST_PLAN.md](TEST_PLAN.md) | Every test with an ID, what it proves, requirement coverage, status (passing, planned or blocked) |
| [TEST_RESULTS.md](TEST_RESULTS.md) | Generated by `npm run verify`: latest results plus run history |
| [BUGS.md](BUGS.md) | BUG-001 to BUG-014; BUG-012 (no item photos on prod) open; BUG-013 and BUG-014 fixed on dev, waiting for prod-push2 |
| [BACKLOG.md](BACKLOG.md) | Deferred items B-001 to B-017 (e.g. per-group admins, auto-archive, retention, exact fair share, placeholder → home screen, admin screens) |
| [PR_TRACKER.md](PR_TRACKER.md) | Feature experiments PR-001 (partial claims), PR-002 (auto-fill), PR-003 (fair-share tuning); test/beta workarounds to resolve before prod PR-004 (personal PINs), PR-005 (testing as others), PR-006 (switch person / sign out), PR-007 (added already joined); candidates from dev review PR-008 (off-list gifts), PR-009 (purchase details), PR-010 (item photos) |
| [BRANCHES.md](BRANCHES.md) | Branch register and status |
| [../CHANGELOG.md](../CHANGELOG.md) | Everything that changed, newest first |

### 4.4 Environments
| File | What it holds |
|---|---|
| [DEV_ENVIRONMENT.md](DEV_ENVIRONMENT.md) | Dev URL, how it's deployed, **how to set the dev admin key**, **rules for the real data on dev (G38)**, synthetic seed and clear steps (only with the TPM's go-ahead), live check results |

---

## 5. Code map (for reference)

| Path | What it is |
|---|---|
| `migrations/` | D1 SQL: `0001_init.sql` (12 tables), `0002_pin_hint.sql`, `0003_admin_changes.sql` (audit log), `0004_review_comments.sql` (dev review comments), `0005_member_joined_via.sql` (how each person joined, G42), `0006_offlist_gifts.sql` (FR-5.9), `0007_reserved_group_code.sql`, `0008_pin_reset_requests.sql` (§7) |
| `src/worker/` | Hono API: identity (join, recover, lookup, hint, me), group requests, rate limits, CSRF, fail-closed pepper check. `routes/account.ts`: creator adds names, sign out, set a new PIN, PIN-reset requests (§7); `routes/lists.ts`: My list, Everyone, My claims, claims, fair share, off-list gifts, notes, version (MVP M5–M12); `lib/items.ts`: item checks and the fair-share rule, shared with the prototype. `embedded.ts` is the dev-deploy entry (ADR-16). |
| `src/worker/admin/protocol.ts` | Admin protocol: change set checks, plan, apply (guarded single batch) |
| `src/worker/routes/admin.ts` | `/api/admin/*`: admin key check (fail closed, rate-limited), read endpoints, plan, apply |
| `src/worker/routes/review.ts`, `src/web/review/` | Dev comment tool: endpoints (off unless `REVIEW_TOOL=on`, never prod) and the Comment button, picking, form and My comments. `identify.ts` is shared with the prototype's flags. |
| `src/web/` | React + shadcn/ui app, brand theme G57 (tokens in `index.css`, VISUAL_DESIGN.md). `copy.ts` holds every on-screen string under its C- ID. Screens: Home, Join (the one way in), NewGroup, Group (My list, Everyone, My claims, saved on the server; 5-second freshness check). Shared `PinBlock` and `NativeSelect`. |
| `src/shared/limits.ts` | Field limits (G1–G17, 4-digit PIN, hint 40 characters) |
| `src/prototype/` | Clickable prototype: scenarios SC-01 to SC-37, mock server (`mockServer.ts`, `mockLists.ts`; reuses the real validation and fair-share rule), "Others in the group" buttons, flags |
| `test/schema`, `test/api`, `test/ui` | Vitest: database rules, API behaviour (including `admin.test.ts`), doc/code wording sync |
| `test/e2e/` | Playwright: getting-in journeys, review screenshots, prototype walkthroughs |
| `scripts/` | `verify.mjs`, `admin.mjs` (`npm run admin`), `build-prototype.mjs`, `embed-assets.mjs`, `dev-seed.mjs` |
| `wrangler.jsonc` / `wrangler.dev.jsonc` | Local config / Cloudflare dev config |

---

## 6. Accounts, access and environments (no secrets here)

| Item | State |
|---|---|
| Cloudflare account | TPM's account, **Free plan**. Upgrade to Workers Paid before prod (ADR-02). |
| Cloudflare API token | Workers + D1, saved as a **network secret on the `sideproj` cloud environment**. Injected by the session proxy, never in the repo or the chat. |
| Cloud environment `sideproj` | Personal, for this repo. Allowed hosts: `api.cloudflare.com`, `giftlist-dev.mcjdonovan.workers.dev`, plus package registries. |
| Dev Worker / D1 | `giftlist-dev` / `giftlist-dev`. Secret `PIN_PEPPER` stored only on Cloudflare. |
| Dev admin key (AR-09) | **Set 2026-12-01.** Worker secret `ADMIN_KEY` on `giftlist-dev`, plus the same key as the network secret "Gift Lists dev admin key" on the `sideproj` environment (header `X-Admin-Key`). Steps to rotate in DEV_ENVIRONMENT.md. |
| Cloudflare Access (admin screens) | Deferred with the admin screens (AR-04, B-017). |
| Retailer sites for auto-fill | Not granted (AR-03). Needed for the PR-002 experiment. |
| Prod | Not created. Needs AR-07 (with its own admin key) and the release gate. |

---

## 7. Where we are and what's next *(updated 2026-12-02)*

**Done:**
- Planning docs; database; identity and group-request APIs.
- **Section 1 (Getting in)**: mapped, built, reviewed in 3 prototype rounds, tested complete by the TPM (2026-11-21). It is also the **prod joining flow** (FR-1.12).
- **Admin protocol** (ADR-17, protocol 1.1): requests, groups, people, PIN resets, review comments; plan → review → apply; audit log. Live on dev (DEV-04). Admin changes are shown to the TPM as **approval cards** in the chat.
- **Comment tool** on dev (DEV_REVIEW.md), working like the prototype's flags.
- **My list, Everyone and My claims built for real (2026-12-02, MVP M5–M12)**: saved on the server, privacy enforced by the server, fair share, off-list gifts, 5-second freshness; prototype scenarios SC-20 to SC-37. They replace the earlier **preview screens** on dev (browser-only sample data): My list, add/edit item (with "who can see it" and Add a photo), Everyone, item details pop-up, fair share, My claims (every person, off-list gifts, purchase details), Invite, People, group switcher. **Review rounds P1, P2 and P3** done (UI_INTERACTION_MAPS §2.0a–§2.0c); the latest fixes are waiting for the TPM's re-check. The comment tool has **Review changes**, a walkthrough for checking each resolved comment in place. **Sample lists** for every test user, with sample photos and working store links (Reset preview).
- **Brand theme (G57)** live on dev and in the prototype (VISUAL_DESIGN.md).
- **Real group on dev** (G38): "Christmas List BETA". The 7 test people were removed on 2026-12-02 at the TPM's request (change set `2026-12-02-clear-test-people`); only Matt D remains. The preview screens on dev no longer show sample lists.

**Decisions that shape the next build:**
| Decision | Where |
|---|---|
| Fair-share threshold: 5+ items, and 3+ and 60%+ of them yours (G45); the buffer setting no longer applies | Brief FR-6.3 v1.4, PR-003 |
| Prod joining rule: link or code → choose name → create own PIN; no joined-bypass or default PIN on prod (G47), enforced by the server | Brief FR-1.12, REL-10, ADM-21 |
| Test/beta approach with real people, default PIN, joined-bypass (G41, G42) | TEST_PLAN §2.16a, PR-004 to PR-007, REL-09 |
| Dev data to prod? Decided at the release checkpoint (G39) | REL-07, DEV_REVIEW §2 |
| Off-list gifts are in v1 (FR-5.9); purchase details and item photos after v1 (G48) | Brief §4a, B-018, B-019 |
| No prod release with any comment open (G40) | REL-08 |

**Open for the TPM:**
- Re-check round P2 on dev (comments marked "Please re-check").
- **Q17:** timeline.
- G30 (extra protection for 4-digit PINs), G31 ("Already here" line), G32 (pre-choose "No, I'm new here").
- PR-003: repurpose or remove the fair-share buffer setting.
- Review the **brand theme (G57)** in the prototype and on dev (live since 2026-12-02); leave comments with the Comment button.
- **prod-push1** (RELEASES.md): decisions PP1-2 to PP1-5 and the release gate, once the lists are built.
- Whether to open a pull request from the work branch.

**MVP:** see [MVP.md](MVP.md) for exactly what ships in the first release to prod (G56).

**Next, as recommended:**
1. **Section 2, My list, built for real:** final maps and wording from the reviewed preview → TPM approval → items API, visibility, stars, delete/restore with tests → prototype scenarios → dev (the preview's My list switches to real data). Replaces B-016.
2. Section 3: Giving (dashboard, claims, fair share by G45) and off-list gifts (FR-5.9).
3. Section 4: Delete, archive and restore, with `group.archive` / `group.restore` in the admin protocol (1.2).
4. Admin screens only if wanted later (B-017).

Each follows the same loop: map, approve, build with tests, prototype scenarios, dev with the Comment button, prod only after the release gate (REL-01 to REL-10).

### Resuming in a new session
1. **Get onto the latest work.** A new Claude session is usually given its own branch, made from `main`, which has none of this project. Fetch the current work branch (top of this handbook) and fast-forward the session's branch to it: `git fetch origin <work-branch>` then `git merge --ff-only FETCH_HEAD`. Push to the session's branch and record it in BRANCHES.md. Pushing to any other branch needs the TPM's go-ahead.
2. Run `npm ci`, then `npm run verify` (it should report PASS).
3. Read this handbook, then [PROJECT_BRIEF.md](PROJECT_BRIEF.md), [UI_INTERACTION_MAPS.md](UI_INTERACTION_MAPS.md) §1.00, [ADMIN_PROTOCOL.md](ADMIN_PROTOCOL.md), [TEST_PLAN.md](TEST_PLAN.md) and [DEV_ENVIRONMENT.md](DEV_ENVIRONMENT.md).
4. Use the `sideproj` cloud environment for anything that touches Cloudflare.
5. Follow the working agreement in §2. When in doubt, ask the TPM.
