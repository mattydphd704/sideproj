# Changelog

All notable changes to this project. Format: [Keep a Changelog](https://keepachangelog.com/). Versions follow semantic versioning once code ships.

## [Unreleased]

- **prod-push3 deployed (2026-12-05):** round P5 C1–C4 on prod (secret items with edit and "Only you can see this item", small pop-up icon, teal item names), version `e621a3d5`, after a prod export; no migrations.

- **Round P5 re-checks (TPM, 2026-12-05):** C3–C6 confirmed. C1 re-opened: off-list gifts are now **secret items** everywhere ("Add secret item for {name} (only visible to you)", "Secret item for {name}", tag "Secret item"). C2 re-opened: secret items show a lock and "Only you can see this item" on Everyone and My claims.

- **Review round P5 (dev comments, 2026-12-05):** C1 "Only you will see it" under Add something not on X's list; C2 Edit for off-list gifts (`PATCH /api/offlist/:id`, giver only); C3 small gift icon in the item pop-up; C4 teal item names; C5 tester theme switch and C6 right-side Comment panel (dev tool only). Tests OFF-03, UI-39 to 41, REV-12, REV-13.

- **prod-push2 deployed (2026-12-03):** BUG-013 and BUG-014 fixes on prod (version `4066b1c3`), after a prod export; no migrations. REL-03 waived again (PP2-1).

- **Dev test group (TPM, 2026-12-03):** "Test Family (dev)" with three made-up people and 13 sample items, for re-checking BUG-013 and BUG-014; filled by `scripts/seed-dev-test.mjs` (dev only). Real data untouched (G38).

- **BUG-014 fixed on dev (TPM, 2026-12-03):** on Everyone and My claims, a tap anywhere on an item block opens its details (its own links and buttons still do only their job). GR-9 updated; test UI-38. On prod with prod-push2.

- **BUG-013 fixed on dev (TPM chose "lock + confirm", 2026-12-02):** forms no longer close on a tap outside; closing with something typed asks "Discard what you typed?" (Keep editing / Discard). GR-10 and C-SHEET-02 to 05 added; test UI-37. On prod with prod-push2.

- **BUG-012 logged (TPM, 2026-12-02):** prod has no way to add a photo to an item; open, to be resolved via B-019 in prod-push2.

- **Admin requests method (TPM, 2026-12-02):** project skill `admin-requests` is the fixed procedure for every admin request; a log-only `admin` branch holds a names-free `ADMIN_LOG.md` (G38). ADMIN_PROTOCOL §8 updated.

- **prod-push1 deployed (2026-12-02):** the MVP (M1–M16) is live at giftlist-prod.mcjdonovan.workers.dev, starting empty, Comment tool off. New: `wrangler.prod.jsonc`, `npm run deploy:prod` with a go-ahead guard (`scripts/prod-guard.mjs`), test REL-12, `npm run admin -- --env prod`. Gate and deploy log in docs/RELEASES.md.

### Review and sign-off process written up, and packaged as a skill (2026-12-02, TPM request)
- **docs/REVIEW_PROCESS.md:** the loop (map → approve → build → prototype → dev → release), the gates, and the **real-time tracking** at each stage (prototype flags and scenario results in a shared store with Re-check; dev Comment tool with open → re-check → confirmed and audited resolutions; release gate). Linked from TEST_PLAN §1 as part of the test approach, and from the handbook.
- **Skill `ui-review-signoff`** (`.claude/skills/ui-review-signoff/`), for other projects: SKILL.md, references for each phase including **how to build the interactive review page and the in-app Comment tool**, templates (interaction map, scenario card, review round, releases), and this project's working code as examples.

### prod-push1 additions: set-up, sign out, forgotten PIN (2026-12-02, UI_INTERACTION_MAPS §7, approved)
- **Code at request time (§7.1):** the group code is reserved when someone asks for a group and shown on the Waiting screen to save with their PIN; before approval it says "This group is waiting for approval" (S-1); on approval the group uses that code. Migration 0007.
- **Creator adds names (§7.2):** asked the first time the creator opens the group alone, and from a person-plus next to People: 5 boxes, Add more, Next → Share the link. Names are "Not joined yet"; each person makes their own PIN (G47).
- **Sign out (§7.3)** on this device, with the group code in the question.
- **Forgotten PIN (§7.4, S-2: A + B):** A, set a new PIN on a device still signed in; B, "Ask for a PIN reset" from a new device; the admin approves with `member.resetPin` (or `pinreset.decline`, admin protocol 1.2) and only the asking device can create the new PIN. Migration 0008. Email or link recovery logged as B-027 (top priority after the MVP); creator removing names as B-028.
- Decisions: B-021, B-022, B-024 after the MVP; B-023 split (Sign out and reset in; Change my PIN after); B-025 reviewed into this set-up change. UI_TASK_MAP T-14 to T-17 with the forgotten-PIN flow.
- Tests: API SET, PPL, OUT, RST (17; RST-05/06 checked against a deliberate break), browser UI-32 to UI-36, prototype SC-38 to SC-43 (PROTO-38 to 43). BUG-011 (test-only database lock) fixed with a retry in the e2e helper.

### MVP build: My list, Everyone and My claims for real (2026-12-02, PP1-1)
- **Server** (`src/worker/routes/lists.ts`): My list (add, edit, star, who can see, remove, restore, delete forever with notes for givers), Everyone (per person, A–Z, states available / yours / taken / removed), "I'll get this" with the fair-share warning (G45) and someone-was-faster, Bought, "Got it" on Updated, "I'm not getting this", off-list gifts, notes, and a one-row version check for 5-second freshness (G50). Privacy is enforced in every response (FR-3.4, FR-3.2, FR-5.5, FR-5.9).
- **Migration 0006:** `items.private_for_member_id` for off-list gifts (additive). The admin protocol's `member.remove` also deletes the removed person's off-list gifts.
- **Screens:** the group screens read and save on the server; the preview banner, samples, photos and purchase details are gone (G49; photos B-019, purchase details B-018). "Describe it (optional)" replaces "Notes" (C-ITEM-13, G51).
- **Tests:** 34 API tests (ITM, VIS, CLM, FS, LIF, OFF, DSH; VIS-01 and VIS-02 checked against deliberate breaks), browser tests UI-25 to UI-28 and ITM-14 (freshness with two people), prototype walkthroughs PROTO-20 to PROTO-37. The preview tests GRP-01 to GRP-08 are retired.
- **Prototype:** scenarios SC-20 to SC-37 with an "Others in the group" panel (Jo or Sam act on their own phones). SC-32 uses 4 of 6 (Alex can also see "Surprise for Alex"); SC-36 uses Jo (Grandma hasn't joined in the shared data).

### Releases: dev and prod split; prod-push1 started (2026-12-02)
- New **docs/RELEASES.md**: environment ledger (what's on dev vs prod) and each prod push managed like a sprint (scope, gate, decisions, deploy log).
- **prod-push1:** the TPM asked to push the MVP so far, then decided (**PP1-1**) to build My list, Everyone and My claims for real first. **The MVP build plan (UI_INTERACTION_MAPS §3–§6) is approved.** Gate status and open decisions PP1-2 to PP1-5 recorded.

### Test data cleared on dev (2026-12-02, TPM request)
- **Sample lists off on dev:** the preview screens start empty in the build deployed to dev, and sample items, claims and notes saved in a browser by earlier versions are removed (people's own items stay). Samples stay on locally and in the prototype for tests and scenarios. New test GRP-08.
- **7 test people removed** from Christmas List BETA (change set `2026-12-02-clear-test-people`, approved by the TPM, dev database exported first). Only Matt D remains.
- **Comment tool:** stays on dev, never on prod; review comments are never copied to prod; they can be cleared once all are resolved and confirmed (DEV_REVIEW.md §1a).

### Review round P4, second pass (2026-12-02)
- **P4-3 reverted** at the TPM's request: person names back to 20 px on My claims and Everyone.
- **P4-4** My list: "Last season" hidden for now (switch off, logic and sample data kept for archive, B-021).
- Tests GRP-01 and GRP-07 updated.

### Review round P4 on dev (2026-12-02): 3 TPM comments fixed
- **P4-1** Item blocks everywhere: clearer edge and a teal bar on the left.
- **P4-2** Everyone and My claims: no picture in the list; the item pop-up shows the photo, or a gift icon when there is none.
- **P4-3** Person names on My claims and Everyone are larger (24 px).
- Tests: GRP-06 updated, new GRP-07. UI_INTERACTION_MAPS §2.0d, §4.1, §4.2, §5.1 and VISUAL_DESIGN.md updated.
- Deployed to dev (version `46e64c92`) after a database export; prototype republished; the 3 comments resolved (change set `2026-12-02-p4-comments`, approved by the TPM) and waiting for re-check.

### Brand theme built (2026-12-02, G57 approved)
- New look across the app: deep teal palette for light and dark mode, Fraunces heading font (self-hosted, AR-11 granted), pill buttons, flat cards, soft filled fields, teal tabs and person names, larger picture spots, 20 px side margins, "Gift Lists" wordmark on Home (C-HOME-01). Changes live in the theme tokens and shared components; no screen's content changed.
- **Nothing lost:** accessibility-tree snapshots of 19 screens and states in light and dark mode are identical before and after, apart from the new wordmark (VISUAL_DESIGN.md §7).
- **Deployed to Cloudflare dev** (version `83b042ad`) after exporting the dev database; live checks in DEV_ENVIRONMENT.md.
- New test **UI-31** (theme in light and dark); **UI-18** updated: Home still has no heading, intro or card title, and now shows the approved wordmark once. Review screenshots regenerated. Prototype rebuilt for the TPM's review.

### Proposed: visual design refresh (2026-12-02), for TPM approval
- **docs/VISUAL_DESIGN.md (G57):** teal palette for light and dark mode (contrast checked), Fraunces headings with the device font for body text, pill buttons, flat cards, soft filled fields and small padding changes. Same components, wording and flows. Before/after review page with screenshots of the real screens (test data only).
- Access request **AR-11** (heading font package). No code changed.
- Session resumed on `claude/beautiful-brown-z7s8tq`; `npm run verify` PASS; MVP build plan approval: "not yet" (TPM).

### MVP defined, and the full plan for the MVP build (2026-12-02)
- Open MVP questions MVP-Q1 to Q6 added to the backlog as **B-021 to B-026**, each marked "decide before prod (REL-11)".
- **docs/MVP.md (G56):** the MVP = the first release to prod: features M1–M14 (built: getting in, prod joining rule, several groups, admin protocol, security, layout; to build: My list, remove/restore, Everyone, My claims, fair share, off-list gifts, freshness, server-enforced privacy), dev-only tools, acceptance (new release item **REL-11**), open questions MVP-Q1 to Q6 (archive/restore, auto-fill, change PIN / sign out, extra PIN protection, small Getting-in points, testing personas) and the post-MVP list.
- UI_INTERACTION_MAPS: the MVP build plan now covers **My list (§3), Everyone (§4) and My claims (§5)**, with the shared API, prototype scenarios SC-20 to SC-37 and tests (§6). New wording C-GRP-08.
- Brief v1.13 (§0 MVP), glossary (MVP, G56), test plan (REL-11), handbook (doc map, working agreement item 11).

### Drafted: Section 2 final maps, My list (2026-12-02), for TPM approval
- UI_INTERACTION_MAPS "Section 2 final" (§3.0–§3.9): scope (in: real list, links, who can see, star, remove/restore/delete forever, nightly clean-up; out: photos, auto-fill, claims, Last season until archive), group-screen rules GR-9 to GR-14 from the reviewed preview, screens, field rules, API and errors, accessibility, prototype scenarios SC-20 to SC-27, tests ITM-09 to ITM-13 and UI-25 to UI-30.
- New wording C-ITEM-34 to 38, C-LIST-25 to 28. Decisions needed: G49 to G54 (renumbered so G50 is the freshness decision).
- **G55 decided:** no automatic deletion. Removed items stay until restored or deleted forever by the owner; data clean-up comes with group expiry (B-010). The 90-day rule is withdrawn from the brief (FR-7.1–7.4, NFR-10, success criterion 8), glossary, schema, architecture, task map and tests. **G54:** typing a price → backlog B-020. Brief v1.12.
- **G53 decided:** remove / restore / delete forever, the 90-day clean-up and what others see ship in this step. Brief v1.11.
- **G52 decided:** items are ordered starred first, then newest first (My list and Everyone). Brief v1.10.
- **G51 decided:** item fields are "What is it?" (the name everywhere), an optional link shown on every view of the item (clickable for others), and one optional "Describe it" box replacing "Or describe it" and "Notes". Brief v1.9; no database change.
- **G50 decided:** your own changes show instantly (and are saved); every tab switch loads the latest; others' changes appear within 5 seconds (was 30). Nothing is pre-filled. Brief v1.8 FR-4.3; `DASHBOARD_REFRESH_SECONDS` 5; architecture capacity re-estimated (about $1 extra in an all-peak month on prod); test ITM-14 planned.
- **G49 decided (option A):** My list, Everyone and My claims go real together in one step; saved items appear on Everyone straight away; My claims fills as people tap "I'll get this".

### Decided: candidate features (Q32, G48, 2026-12-02)
- **Off-list gifts (PR-008) join v1** as brief FR-5.9 (built with Section 3).
- **Purchase details (PR-009) and item photos (PR-010) wait until after v1** (backlog B-018, B-019); R2 (AR-10) isn't needed for v1. They stay in the dev preview for now.
- Brief v1.7, PR tracker (new status `deferred`), backlog, glossary G48, test plan, schema, architecture, task map and handbook updated.

### Changed: TPM review round P3 (2026-12-02)
- P3-6 (re-opened): moving an item between "still to buy" and "Bought" now glides (FLIP animation, 380 ms; the switch responds instantly; instant under reduced motion). A first attempt with the browser's View Transitions made the switch flicker back for a moment; the tests caught it before release.
- Photo option on off-list gifts too (one shared photo control, same rules); the "Add a photo" heading removed everywhere.
- My claims: per person, items still to buy first, bought items grouped below under "Bought (n)"; ticking Bought moves an item down.
- **Review changes** in the comment tool: a walkthrough of comments waiting for a re-check that goes to each one's screen (reopening its pop-up), points at the element, and shows the comment and resolution, with Confirmed / Still not right / Show me again / Skip; "Show me" on each comment. Comments keep which pop-up and item they were on.
- **Sample lists for every test user** with sample photos (generated placeholders) on some items and working links to real store search pages; thumbnails on Everyone and My claims.
- Tests REV-11, GRP-06; REV-02 extended. Docs: UI maps §2.0c, DEV_REVIEW §3, brief v1.6, glossary, schema, test plan, PR tracker, handbook.

### Documentation audit and prod joining rule (2026-12-02)
- **Prod joining rule (G47, brief FR-1.12):** on prod, a person on a new browser opens the link (or enters the group code), chooses their name and creates their own PIN. The server now **refuses `member.add` `"as": "joined"` on prod** (test ADM-21, checked against a deliberate break); default PINs and testing as others are dev only. New release item **REL-10**.
- Brief v1.5: FR-1.12; FR-2.2 note; review decisions folded in (FR-3.6 picture, FR-4.4 item details, FR-4.5 layout, FR-5.3 every person in My claims, FR-5.4 confirmation); new §4a candidates PR-008 to PR-010; Q17 resolved except timeline; Q32 added; next steps current.
- Glossary rev 6: G47; prod rule on the member transitions; Part D rows for item photos, off-list gifts, purchase details and fair-share messages; terms for preview data and the prod rule.
- Task map v0.3: status current, G19–G23 statuses, candidate tasks T-41 to T-43, screen map updated. Interaction maps: status and §2.0 screens/samples current (G45 rule).
- Architecture: fair-share step uses G45; §6.11 environment rules (test/beta vs prod); AR-08 marked approved; AR-10 (R2 for photos, future). Schema §7a: candidate fields not in the schema yet; buffer marked unused.
- Test plan: ADM-21, REL-10, planned OFF/BUY/PHO tests, coverage updated. Handbook §7 rewritten to today's state; working-agreement item 10. Dev environment, dev review, backlog, PR tracker and admin protocol aligned.

### Changed: TPM review round P2 (2026-12-02)
- **Fair-share threshold (G45, brief v1.4):** a warning only when the person has 5+ items and you'd have 3+ and 60%+ of them. Replaces the waiting-givers rule; the buffer setting no longer applies (PR-003 decides its future). The My claims reminder is one line: "Leave some for others · You have 3 of 5 items."
- Off-list gifts (PR-008) move to My claims: every person has a section ending with "Add something not on [Name's] list".
- Item pop-up opens from My claims too; "Are you sure?" with "Yes, remove from my claimed list for [Name]" / "No, keep as claimed for [Name]".
- Design: items as bordered blocks with bold, larger names and a separate action strip; bold person names with collapse/expand (items only).
- Samples: one person has 5 items so the new threshold can be seen (Reset preview). Log: UI_INTERACTION_MAPS §2.0b. Tests GRP-02, GRP-04 updated.
- **Add a photo** to an item (candidate **PR-010**; preview keeps a small copy in the browser; the real build needs R2 storage and an access request). Purchase details start empty with example text (placeholders). Test GRP-05.

### Changed: TPM review round P1, 8 comments on the dev preview (2026-12-01)
- Picture spot on items (real pictures with auto-fill, PR-002); item details as a centred pop-up with more details.
- New candidates in the preview: **PR-008** off-list gifts (only the giver sees them) and **PR-009** purchase details after Bought (only the claimer sees them).
- My claims: count by each name ("2 items · 1 bought"), the fair-share reminder below the items, a confirmation before un-getting something bought.
- Possessive names fixed ("Christina & Kids' list"). Answered: the "No longer on … list" note is correct (FR-7.2).
- Members lookup returns the group's currency (for amounts). Test GRP-04; a bug in the amount check was caught by it and fixed before release.
- Log: UI_INTERACTION_MAPS §2.0a.
- BUG-010: new `ws` security advisory (dev tooling only); pinned `ws` 8.23.0 via `overrides` under ADR-13. Audit clean.

### Added: Sections 2–4 as preview screens on dev (2026-12-01)
- At the TPM's request, the rest of the mapped workflow is walkable for comments: group switcher, Invite (real link), People (real members), tabs Everyone / My list / My claims; My list (empty state, add/edit with "this exact item" or "something like this", up to 5 links, notes, **who can see it**, Really want, Remove → Removed for 90 days → Restore or Delete forever, Last season → Re-add); Everyone (item details, I'll get this, fair-share warning, someone faster); My claims (Bought, I'm not getting this, Updated, removed by owner, note for deleted items, fair-share nudge).
- Items and claims are **preview data in the browser only** (`src/web/preview/store.ts`), seeded with *Sample:* items for real members; nothing goes to the server. Reset preview starts again.
- New `GET /api/groups/:id/members` (G19) for signed-in members, with the invite link (ID-26). The temporary inside-the-group placeholder is replaced (C-TMP IDs retired).
- Wording C-GRP, C-NAV, C-PREV, C-SHEET, C-INV, C-PPL, C-LIST, C-ITEM, C-ALL, C-CLM in UI_INTERACTION_MAPS §2.1 (L-labels), synced by UI-13. Comments name each sheet and screen.
- Tests GRP-01 to GRP-03 (browser), ID-26. Screenshot 12 is now My list.

### Added: add test/beta people already joined, with field mapping enforced (2026-12-01)
- `member.add` keeps both options: `"as": "pending"` (default, "Not joined yet") and new `"as": "joined"` (admin protocol 1.1): joined with no PIN, so they can be chosen for items and count for fair share at once; the first PIN entered becomes theirs (G42). Workaround **PR-007**.
- Migration **0005**: `members.joined_via` (`pin` or `admin`) records how someone became joined, so `joined_at` keeps one meaning. Triggers refuse a joined member without it, a pending member with it, and any change to it.
- Glossary: member fields corrected and completed (`status` includes `removed`; `pin_salt`, `joined_via`, `removed_at`; `added_by` and `joined_at` defined precisely), and C2 now lists **every member transition and exactly which fields it writes**, plus how the admin view's states map to fields. Test safety: test and beta change member state only through these transitions.
- Admin view shows "Joined, no PIN yet". Tests SCH-18, ADM-19, ADM-20.
- BUG-009 fixed: a flaky audit-log check (timestamps could contain the test PIN's digits).

### Test and beta approach (2026-12-01)
- The TPM's real group "Christmas List BETA" was approved on dev through the admin protocol (approval card in the chat).
- **G41, TEST_PLAN §2.16a:** test = the TPM alone, playing other people in private windows with a default PIN; beta = family open the invite link, choose their name and enter the default PIN. Beta readiness checklist BETA-01 to BETA-05. No code needed: it uses the existing added-person and PIN-reset flows.
- Workarounds logged as **PR-004** (personal PINs instead of a shared default), **PR-005** (testing as others without using real names), **PR-006** (switch person / sign out). New release item **REL-09**: resolved or explicitly accepted before prod.
- G38 rule 5 updated to match.

### Added: dev comment tool (2026-12-01)
- **Comment button on the dev app** (TPM approved): the prototype's flagging inside the real app. Tap an element (its C- ID is captured) or the whole screen; Change / Question / Doesn't work; this screen, every place the screen appears, or the whole app. My comments shows each one's state; resolved ones ask the TPM to re-check (Confirmed / Still not right, which re-opens with history).
- Off everywhere except dev (`REVIEW_TOOL = "on"` in `wrangler.dev.jsonc`); never on prod (404, no button).
- Migration **0004** `review_comments`; endpoints `/api/review/*`; admin read `/api/admin/comments`; admin protocol **1.1** adds `comment.resolve`; `npm run admin -- comments`.
- The prototype's element identification moved to `src/web/review/identify.ts` and is shared.
- Tests REV-01 to REV-10 (API and browser); SMK-01 now expects 14 tables.
- Handbook: every feature section follows the full loop, prototype included, then dev with the Comment button.

### Dev as the testbed (2026-12-01)
- `docs/DEV_REVIEW.md`: the TPM tests on dev with real data and leaves comments; each is resolved Done or Won't fix and confirmed (DR-1 to DR-5). Nothing goes to prod with a comment open (REL-08, G40).
- Checkpoint REL-07 (G39): before prod, decide whether to start empty or promote the dev data through a reviewed plan (PINs set again, new codes).
- Proposed, awaiting approval: an in-app comment tool on dev only (DEV_REVIEW.md §3).
- REL-04 updated for the admin key (ADR-17).

### Admin protocol live on dev (2026-12-01)
- **G38:** dev now holds the TPM's real group and list, entered as an end user. Real data stays only in the dev database (never in the repo, tests, screenshots or logs), and nothing wipes or re-seeds dev without the TPM's go-ahead.
- The TPM set the dev admin key (AR-09): Worker secret `ADMIN_KEY` plus the session's network secret. Admin endpoints are on for dev.
- DEV-04 passed: reads, plan → apply, stale plan refused, replay. Test traces removed; the dev database is empty.
- BUG-008 (open, monitoring): a burst of 500s on dev admin reads, not reproduced. Admin-only error details outside prod added for diagnosis (ADM-18).

### Added: admin protocol, branch `claude/beautiful-brown-z7s8tq` (2026-11-21)
- **No admin screens for now (TPM, G34).** Admin work goes through the **admin protocol `giftlist-admin/1`** (`docs/ADMIN_PROTOCOL.md`): read the request queue, groups and people; change things only through **plan → review → apply**, all or nothing, once only, refused if anything changed since the plan.
- **ADR-17** (supersedes ADR-04 for now): admin endpoints `/api/admin/*` protected by an **admin key** (`X-Admin-Key`, Worker secret `ADMIN_KEY`, fail closed, wrong keys rate-limited). On dev the key is added by the session's proxy, so the engineer never sees it (AR-09). Cloudflare Access and admin screens move to backlog B-017 (AR-04 deferred).
- Operations: `request.approve`, `request.decline`, `group.create`, `member.add`, `member.remove` (full clean-up per schema §4.5), `member.resetPin` (also lifts a lock), `group.setFairShare` (0.5–3, G36). Archive and restore follow as protocol 1.1 once items exist.
- Migration **0003**: `admin_changes` audit log (no codes, PINs, hints or keys).
- `npm run admin` command line (`scripts/admin.mjs`). `scripts/dev-requests.mjs` retired.
- Tests ADM-01 to ADM-17 (16 built and passing; ADM-08 waits for items). Key check and apply guard checked against deliberate breaks. SMK-01 now expects 13 tables.
- Docs: brief v1.3 (roles, FR-2, NFR-7), glossary rev 5 (admin key, admin protocol, change set, plan, apply, audit log; B11, C6; G34–G37), architecture v1.1 (§6.8, §7, AD-17, AR-04 deferred, AR-09), schema §3.13, UI task map §3.5 note, test plan §2.10, backlog B-017, dev environment (admin key steps), branch register.
- **Deployed to Cloudflare dev** (commit `349cff1`): migration 0003 applied to the remote D1; the admin endpoints answer 503 until the TPM sets the dev admin key (AR-09). DEV-04 partly passed.
- BUG-007 fixed: `npm run verify` now creates the gitignored `.dev.vars` from `.dev.vars.example` on a fresh checkout (ENV-09 had failed with a 500).
- Handbook brought up to date, including the fixes from its review: how to resume on a new session's branch, the branch register, the order of the review-round sections, the blocked dev checks.

### Added: UI and workflow, branch `claude/sharp-knuth-889h6a-ui-workflow` (2026-11-21)
- ADR-15: shadcn/ui is the design language.
- G18 decided: build the APIs and the UI together, screen by screen.
- `docs/UI_INTERACTION_MAPS.md` Section 1 (Getting in, T-01 to T-08) drafted: flows, phone wireframes with shadcn components, every piece of wording with a C- ID, API calls and error handling, accessibility, open points G24 to G28, and planned tests UI-01 to UI-14.
- AR-08 (shadcn packages) prepared for approval.

### Housekeeping (2026-11-21)
- Dev test data cleared at the TPM's request. The database is empty, with schema and migrations kept. Re-seed steps are in `docs/DEV_ENVIRONMENT.md`.
- `docs/PROJECT_HANDBOOK.md` added: how we work, the review loop, testing rules, a map of every document and code area, accounts and access state, next steps, and how to resume in a new session.

### Deployed: Cloudflare dev (2026-11-21)
- **Dev app live: https://giftlist-dev.mcjdonovan.workers.dev** (AR-01). Worker `giftlist-dev`, D1 `giftlist-dev` (migrations 0001–0002), secret `PIN_PEPPER` set only on Cloudflare.
- Seeded with the Smith Family test group (`SMTH-2345`), using the same data as the prototype (`scripts/dev-seed.mjs`).
- ADR-16: the dev deploy embeds the web app in the Worker (`wrangler.dev.jsonc`, `src/worker/embedded.ts`, `scripts/embed-assets.mjs`, `npm run deploy:dev`), because this environment's proxy blocks the separate asset upload.
- `scripts/dev-requests.mjs`: the engineer approves or declines dev group requests until the admin area exists.
- Live checks DEV-01, DEV-02, DEV-03, DEV-05 (part) and DEV-08 passed; test traces removed. See `docs/DEV_ENVIRONMENT.md`.

### Changed: TPM review round 3, all open flags resolved (2026-11-21)
- **Global flag, dark mode:** outline buttons (e.g. "Start a new group") get a visible surface and border, and borders are stronger in dark mode. A `dark:` variant follows both the device setting and an explicit `data-theme`. App-wide.
- **One way in:** the Join screen's dropdown lists everyone in the group (reverses R1-4, G33). Returning people choose their name and enter only their PIN. After a wrong PIN: "I don't have a PIN yet" (explains, suggests e.g. "Alex B", "Use a different name") and "I can't remember my PIN" (hint + ask the organiser). A new person typing a taken name is asked "Is that you?". The separate Sign back in screen is removed (`/j/<code>/back` opens Join). Brief v1.2 (FR-1.7, FR-2.2, new FR-1.11). Server unchanged.
- Global rules GR-1 and GR-2 rewritten, plus §1.2/§1.3 and the wording tables. Six C-REC IDs and three C-JOIN/C-ERR IDs retired; C-JOIN-32–35 and C-REC-16–19 added.
- Prototype: SC-11 moved to the backlog (B-015); SC-04 and SC-06 rewritten; SC-13 added. The placeholder screen is to be replaced by each person's home screen (B-016).
- BUG-006 fixed: "There's already a Alex" grammar, found by the walkthrough test.
- Tests: UI-06, 08, 09, 15, 17 and 21 rewritten; UI-22 to UI-24 and PROTO-15 added.

### Added: prototype progress and global changes (2026-11-21)
- "Works as expected" puts a green check on the scenario, and the top bar shows "N of 12 working".
- "Global change" button: a change that applies to every scenario showing the same screen, or to every screen. It appears in every affected scenario and is resolved once for all of them. Scenarios passed before a global fix show "Re-check".
- Each scenario lists the screens it passes through. Flags record their screen and scope.
- Tests PROTO-13 (green check and count) and PROTO-14 (a global change reaches exactly the scenarios that share the screen).

### Changed: TPM review round 2, global workflow logic (2026-11-21)
- **Global rules GR-1 to GR-8** for every Getting-in screen and scenario (`UI_INTERACTION_MAPS.md` §1.00): one flow map, the same layout for the same screen, consistent timing for problems, the phone's own picker for dropdowns, and one shared data set for the prototype.
- Join screen: "Have you already been added?" is always shown and answered first. "Your name" appears for new people only. The PIN block appears once that's answered. With nobody waiting, "No, I'm new here" is already chosen (G32).
- One shared "About your PIN" block (`PinBlock`) for Join and Start a group. PINs are checked the moment the 4th number is typed, with "PINs match." The hint is checked as you type. Name and group name are checked when you leave the field.
- All dropdowns use a styled native picker (`NativeSelect`). The custom pop-up Select is no longer used.
- Prototype: all 12 scenarios use the same Smith Family data. Cards show "How they arrive" and "This browser" and expand to the group data. Steps are rewritten to the global flow. The engineer's response appears on each marked result.
- Bugs found by the new scenario walkthroughs and fixed: **BUG-004** (stale group details reused on the Join screen) and **BUG-005** (a closed screen could still navigate).
- Tests: UI-15 updated; UI-19, UI-20, UI-21 and PROTO-00 to PROTO-12 added; `npm run verify` now also builds and walks the prototype (ENV-11).

### Changed: prototype scenario picker (2026-11-21)
- All 12 setup and sign-in scenarios are always visible, grouped into 4 workflows, with Previous and Next buttons. Previously, at narrower widths the list collapsed into a dropdown and only SC-01 was obvious (TPM feedback).

### Added: clickable prototype (2026-11-21)
- `src/prototype/`: the real Section 1 screens in a phone frame, with a pretend in-page server (same validation and messages as the Worker), 12 workflow scenarios (SC-01 to SC-12), in-line flagging (records the C- wording ID of the tapped element) and pass/fail per scenario. Published privately as an artifact, with flags stored in its shared database. `npm run prototype` rebuilds it.
- The router can keep its path in memory (for the prototype). Theme tokens also honour an explicit `data-theme` setting.

### Changed: TPM UI review round 1 (2026-11-21)
- Home: "Gift Lists" heading, intro line and "Have a group code?" removed; the header line is kept for future use (R1-1).
- Scenarios documented for how people reach frames 06–08 (R1-2).
- PINs are exactly 4 numbers, shown while typing, with an optional PIN hint (40 characters at most, can't contain the PIN, shown on request on Sign back in, cleared by a PIN reset). Brief v1.1 (FR-1.4, FR-1.7, NFR-4), G29, migration `0002_pin_hint.sql`, new `POST /api/groups/hint` (R1-3).
- The Join screen's pre-added names are a "Have you already been added?" dropdown listing only people who haven't signed in yet (FR-2.2) (R1-4).
- Tests: ID-11 updated; ID-23–25, REQ-07, UI-15–18 added; UI-05 updated. Screenshots regenerated (20).
- Open for TPM: G30 (extra protection for 4-digit PINs), G31 (keep the "Already here" line).

### Added: Section 1 screens built (2026-11-21)
- AR-08 approved and installed (shadcn/ui: Tailwind 4, Radix UI, lucide icons, sonner, input-otp and helpers): 0 vulnerabilities, no install scripts.
- API: `POST /api/group-requests` and `GET /api/group-requests/current` (request, wait, approve or decline, with automatic move-in); recovery reports `pinWasReset` (G25); lookup returns the group ID; the API fails closed without a proper PIN secret key.
- UI: shadcn theme (light and dark follow the device) and components, a wording file (`src/web/copy.ts`) keyed by C- IDs, and screens for Home, Join (with pre-added names), Sign back in (with lockout), Start a group, Waiting and Declined, plus a temporary "inside a group" screen.
- Tests: REQ-01 to REQ-06, ID-22, CFG-01, and UI-01 to UI-14 in a real browser on phone and desktop. UI-13 keeps the doc wording and the code wording identical. `npm run verify` now includes the browser tests (ENV-10).
- `npm run screens` captures 18 review screenshots in `docs/screens/section-1/`.
- Fixed BUG-003: long group names made the Join button overflow at 360 px. Found by UI-12.
- `docs/UI_TASK_MAP.md` v0.1: 50 user tasks and system events (T-01 to T-59, S-01 to S-07), an end-to-end workflow map, an admin workflow map, the lifecycle of one gift across people, the screen map, 18 wording decisions (L1 to L18) and open points G18 to G23.

### Process (2026-11-21)
- ADR-14: branching workflow. Step 4 work is on branch `claude/sharp-knuth-889h6a-step4-views`, cut from `2ca0f3d`.
- The type-check label in `verify` now reads "src, tests, scripts".
- `docs/BRANCHES.md` added. UI and workflow work moves to `claude/sharp-knuth-889h6a-ui-workflow`, and the step 4 branch is paused and kept.

### Added: planning phase (2026-11-21)
- `docs/PROJECT_BRIEF.md` v1.0: requirements, with questions Q1 to Q31 resolved.
- `docs/GLOSSARY.md`: terms, field catalogue, lifecycles, what each viewer sees, decisions G1 to G17.
- `docs/ARCHITECTURE.md` v1.0: Cloudflare Workers + D1 design, plan compatibility, access requests.
- `docs/DATA_SCHEMA.md` v1.0: 12 tables, key queries, lifecycle mapping.
- `docs/DECISIONS/`: ADR-01 to ADR-12.
- `docs/PR_TRACKER.md` (PR-001 to PR-003), `docs/BACKLOG.md` (B-001 to B-014), `docs/BUGS.md`.

### Added: project setup and database (2026-11-21)
- Dependencies under the ADR-13 policy: exact versions, lockfile checksums, versions at least 14 days old, no install scripts, `npm audit` clean (0 vulnerabilities).
- Worker (Hono) with `/api/health`, a placeholder nightly job, and the `/j/*` invite path served by the app.
- Placeholder React web app.
- `migrations/0001_init.sql`: all 12 tables from `DATA_SCHEMA.md` v1.0.
- 23 schema tests: foreign keys, length limits (G1, G4, G6), unique display names, group codes, link limits (G8), price and currency (G16), URL format, one live claim per item including 5 simultaneous claims, and cascade on permanent delete (G14).
- Fixed BUG-001 (audit findings) and worked around BUG-002 (npm crash).

### Added: test tracking (2026-11-21)
- `docs/TEST_PLAN.md`: every test with an ID, what it proves, and requirement and success-criteria coverage (137 tests: 32 passing, 97 planned, 8 blocked on access).
- `npm run verify` (`scripts/verify.mjs`): runs 9 environment checks plus the full test suite and writes `docs/TEST_RESULTS.md`, with run history.
- Test IDs added to every test name for traceability.

### Added: identity and access (2026-11-21)
- `POST /api/join`: join with a group code, display name and PIN. Picking a pending name on first visit sets its PIN.
- `POST /api/recover`: sign in on a new device with name and PIN. Lockout after 5 wrong PINs for 15 minutes. After an admin PIN reset, the next PIN entered becomes the new one.
- `POST /api/groups/lookup`: group name and member list for the join and recovery screens.
- `GET /api/me`: every group this browser belongs to, for the group switcher.
- Secure member cookies (`HttpOnly`, `Secure`, `SameSite=Lax`, 400 days, one per group). Only token hashes are stored.
- PINs stored as HMAC-SHA-256 with a salt and pepper (ADR-05).
- Rate limits (G15) with hashed keys. CSRF protection on all data-changing requests. Group codes accepted with or without the dash, in any case. Logs never include codes, PINs or tokens.
- 23 identity tests (ID-01 to ID-21). The CSRF and lockout tests were confirmed to fail when their protection is deliberately removed.
- `@types/node` added (approved), so type checking now covers tests and scripts.
