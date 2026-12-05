# Test Plan: Gift List Tracker v1

| | |
|---|---|
| **Status** | v1.0, living document |
| **Last updated** | 2026-11-21 |
| **Results** | [TEST_RESULTS.md](TEST_RESULTS.md), regenerated on every `npm run verify` |
| **Defects** | [BUGS.md](BUGS.md) |

This plan lists **every test we run or will run**, what each one proves, and which requirement it covers. Each test has an ID. The same ID appears in the test's name in the code and in the results file, so any line can be traced from requirement → test → result.

**Status:**
- ✅ **Passing**: implemented and passing in the latest run
- 🟡 **Planned**: written down here, not built yet
- 🔒 **Blocked**: needs access that hasn't been granted yet (AR-xx)
- ❌ **Failing**: see BUGS.md

---

## 1. How testing works

> **Review and sign-off is part of this test approach** (TPM, 2026-12-02): every screen and workflow passes the owner's review in the clickable prototype (flags and per-scenario results, tracked live in a shared store, PROTO-nn walkthroughs keep the cards honest) and then on dev (in-app Comment button, open → re-check → confirmed, resolutions audited), before the release gate counts them (REL-02, REL-08). See **[REVIEW_PROCESS.md](REVIEW_PROCESS.md)**; reusable as the `ui-review-signoff` skill.

### 1.1 Levels

| Level | What it checks | Tool | Where it runs | Who runs it |
|---|---|---|---|---|
| **Environment checks (ENV)** | Install, security audit, types, build, migrations, the app starts | `scripts/verify.mjs` | Local | Engineer, before every code commit |
| **Schema tests (SCH, CLM)** | Rules the database itself enforces | Vitest + local D1 | Local | Automatic |
| **API tests (ID, REQ, ITM, CLM, FS, LIF, ADM, DSH)** | Each endpoint's behaviour and error cases | Vitest + local D1 + Hono `app.request()` | Local | Automatic |
| **View tests (VIS)** | **What each viewer can and can't receive** (glossary Part D): the surprise rule and hidden items | Vitest | Local | Automatic |
| **Auto-fill tests (AF)** | Extracting product details, and safety limits | Vitest + saved sample pages | Local | Automatic |
| **End-to-end tests (E2E)** | Whole user journeys in a real browser, at phone and desktop sizes | Playwright | Local, then dev | Automatic |
| **Scenario suites (PR-001/002/003)** | Feature experiments and tuning | Vitest + Playwright | Local and dev | Engineer, results reviewed by TPM |
| **Dev environment tests (DEV)** | The same app on real Cloudflare | Scripted calls + Playwright | Cloudflare dev | 🔒 AR-01 |
| **User acceptance (UAT)** | The TPM uses the app on dev from a manual checklist | Manual | Cloudflare dev | TPM |
| **Release gate (REL)** | Prod readiness checklist | Manual + scripted | — | TPM signs off |

### 1.2 Rules
1. **Every code commit runs `npm run verify` first** and commits the refreshed `TEST_RESULTS.md`, so you can see the result for each change.
2. **New features get tests before or alongside the code**, and their IDs are added to this plan.
3. **A failing test is never skipped, disabled or deleted to get a green run.** It's fixed, or logged in BUGS.md with the test ID, and the run is reported as FAIL.
4. **Tests use no real data and no internet.** Auto-fill uses saved sample pages. Real retailer tests need AR-03.
5. **Every bug fix adds a test** that would have caught it.
6. **Tests are checked against deliberate breaks.** For security-critical tests, the engineer temporarily breaks the protection to confirm the test fails, then restores it. Done for ID-19 (CSRF) and ID-09 (PIN lockout) on 2026-11-21.

### 1.3 How you can check results
- **Read [TEST_RESULTS.md](TEST_RESULTS.md) on GitHub:** the latest result, every check and test with ✅/❌, and a history of runs.
- **Or run it yourself** in a checkout:

```bash
npm ci
```

```bash
npm run verify
```

### 1.4 Entry and exit criteria

| Stage | Can start when | Done when |
|---|---|---|
| Local feature work | Previous `verify` is PASS | Feature tests pass, `verify` is PASS, docs are updated |
| Deploy to dev | All local tests pass, AR-01 granted | DEV-* pass |
| TPM acceptance | DEV-* pass | TPM signs off the UAT checklist |
| Prod | UAT signed off; Workers Paid enabled (ADR-02); AR-07 granted | REL-* complete, TPM go-ahead |

---

## 2. Test catalogue

### 2.1 Environment checks (ENV): ✅ automated in `scripts/verify.mjs`
| ID | Check | Proves | Status |
|---|---|---|---|
| ENV-01 | Clean install from the lockfile (`npm ci`) | The exact pinned packages install, with checksums verified (ADR-13) | ✅ |
| ENV-02 | Security audit (`npm audit`) | No known vulnerabilities in our dependencies | ✅ |
| ENV-03 | Type check | No type errors in app code, tests or scripts | ✅ |
| ENV-04 | Production build | The web app and Worker build | ✅ |
| ENV-05 | Migrations apply to an empty database | The schema installs cleanly with Cloudflare's own tool | ✅ |
| ENV-06 | Automated test suite | All Vitest tests pass | ✅ |
| ENV-07 | Health check | The Worker runs and reaches the database | ✅ |
| ENV-08 | `/j/<code>` serves the app | Invite links open the app (FR-1.10) | ✅ |
| ENV-09 | Unknown API path → JSON 404 | No crashes or stray pages for bad paths | ✅ |
| ENV-10 | End-to-end browser tests (Playwright, phone and desktop) | Screens work in a real browser | ✅ |
| ENV-11 | Prototype builds, and every scenario walks as its card describes | Scenario cards match the screens | ✅ |

### 2.2 Database schema (SMK, SCH, CLM): ✅ `test/schema/`
| ID | Test | Requirement | Status |
|---|---|---|---|
| SMK-01 | All 14 tables exist (12 + `admin_changes`, migration 0003, + `review_comments`, migration 0004) | DATA_SCHEMA §2 | ✅ |
| SCH-01 | Foreign keys enforced | DATA_SCHEMA §1 | ✅ |
| SCH-02 | Group code is exactly 8 characters | G2 | ✅ |
| SCH-03 | Group codes are unique | NFR-3 | ✅ |
| SCH-04 | Group name 60 characters at most | G1 | ✅ |
| SCH-05 | Display names unique in a group, ignoring case | Q12 | ✅ |
| SCH-06 | Same name allowed in different groups | Q12 | ✅ |
| SCH-07 | A removed member's name can be reused | G12 interim (B-013) | ✅ |
| SCH-08 | Display name 30 characters at most | G4 | ✅ |
| SCH-09 | Title 100 characters at most, not blank | G6 | ✅ |
| SCH-10 | Deleted item must record when it was deleted | FR-7.1 | ✅ |
| SCH-11 | Archived item must belong to an archive batch | FR-7.3 | ✅ |
| SCH-12 | Mode and visibility only accept glossary values | FR-3.1a, FR-3.2 | ✅ |
| SCH-13 | Link needs a URL or a description | FR-3.1a | ✅ |
| SCH-14 | 5 links at most per item | G8 | ✅ |
| SCH-15 | Price needs a currency and isn't negative | G16 | ✅ |
| SCH-16 | URLs must be http(s), so `javascript:` is rejected | Security | ✅ |
| SCH-17 | Permanent delete removes links, visibility and all claims | FR-7.2, G14 | ✅ |
| SCH-18 | `members.joined_via` is required for joined members, empty for pending ones, a known value, and never changed (triggers, migration 0005) | G42, glossary C2 | ✅ (checked against a deliberate break) |
| CLM-01 | Second live claim on an item is rejected | NFR-2 | ✅ |
| CLM-02 | A frozen (archived) claim also blocks a second claim | NFR-2, FR-7.3 | ✅ |
| CLM-03 | After release, someone else can claim | FR-5.4 | ✅ |
| CLM-04 | **5 simultaneous claims → exactly 1 succeeds** | NFR-2, success criterion 4 | ✅ |
| CLM-05 | Released claim must record when it was released | DATA_SCHEMA §3.8 | ✅ |

### 2.3 Identity and access (ID): ✅ `test/api/identity.test.ts`
| ID | Test | Requirement | Status |
|---|---|---|---|
| ID-01 | Join with a valid code → joined member, token cookie set | FR-1.3–1.5 | ✅ |
| ID-02 | Wrong or unknown code → the same generic error (doesn't reveal whether a group exists) | FR-1.10, NFR-3 | ✅ |
| ID-03 | Duplicate display name rejected with a clear message | Q12 | ✅ |
| ID-04 | Picking a pending name on first visit sets the PIN and joins | FR-2.2 | ✅ |
| ID-05 | Cookie is `HttpOnly`, `Secure` and `SameSite=Lax`; one cookie per group | Arch §6.1 | ✅ |
| ID-06 | Only the token's hash is stored; the raw token never appears in the database | NFR-4, ADR-05 | ✅ |
| ID-07 | Recovery with the correct PIN issues a new token; other devices stay signed in | FR-1.7 | ✅ |
| ID-08 | Wrong PIN increases the failure count | NFR-4 | ✅ |
| ID-09 | 5 wrong PINs → locked for 15 minutes, even with the correct PIN | NFR-4, G15 | ✅ |
| ID-10 | Lock expires after 15 minutes and the count resets on success | NFR-4 | ✅ |
| ID-11 | PIN must be exactly 4 digits (changed in TPM UI review round 1) | FR-1.4 | ✅ |
| ID-12 | PIN stored as a salted HMAC with a pepper, never in plain text | ADR-05 | ✅ |
| ID-13a | 10 **failed** attempts from one IP in 15 minutes → blocked, even with a valid code | G15, NFR-3 | ✅ |
| ID-13b | More than 30 attempts on one group code in an hour → blocked | G15, NFR-3 | ✅ |
| ID-13c | Rate-limit keys store hashes, never IP addresses or codes | DATA_SCHEMA §3.11 | ✅ |
| ID-14 | `/j/` code accepted with or without the dash, in any case | FR-1.10 | ✅ |
| ID-15 | Group codes, PINs and tokens never appear in logs | Arch §6.9, §6.10 | ✅ |
| ID-16 | One browser in several groups: `/api/me` lists them all | FR-1.9 | ✅ |
| ID-17 | Removed member's tokens stop working | FR-2.3 | ✅ |
| ID-18 | Admin PIN reset signs the member out everywhere | G5 | ✅ |
| ID-19 | Requests that change data without the app's custom header are rejected (CSRF) | Arch §6.1 | ✅ |
| ID-20 | A pending member has no session until they set a PIN, so they can't act as a giver. The recipient and visibility parts are tested in ITM-06 and FS-05. | FR-5.8 | ✅ |
| ID-23 | Optional PIN hint: saved, 40 characters at most, can't contain the PIN | G29 | ✅ |
| ID-24 | Hint endpoint returns only a joined member's hint; lookup never includes hints | G29 | ✅ |
| ID-25 | An admin PIN reset also clears the hint | G29 | ✅ |
| ID-26 | Who's in a group (`GET /api/groups/:id/members`, G19): only its signed-in members get names, joined or not, which is them, and the invite link; nobody else (same 404 whether or not the group exists) | FR-1.8, NFR-5 | ✅ |
| ID-21 | Code lookup returns the group name and member names, with pending ones flagged; removed members and IDs aren't included | FR-1.7, FR-2.2 | ✅ |

### 2.4 Group requests (REQ): ✅ `test/api/groupRequests.test.ts`
| ID | Test | Requirement | Status |
|---|---|---|---|
| REQ-01 | Submit a request (group name, currency, name, PIN) → pending, request cookie set | FR-1.2 | ✅ |
| REQ-02 | Status check shows "waiting" while pending | FR-1.2 | ✅ |
| REQ-03 | Approve → group created, requester is the first joined member, browser moved in automatically | FR-1.2 | ✅ |
| REQ-04 | Decline → requester sees declined; no group created | FR-1.2 | ✅ |
| REQ-05 | Request rate limit: more than 5 per network per hour is blocked | NFR-3 | ✅ |
| REQ-01b | Request fields validated (group name, currency, name, PIN) | FR-1.2 | ✅ |
| REQ-07 | A hint given with a group request carries over to the new member | G29 | ✅ |
| REQ-06 | No request cookie → "no request" | FR-1.2 | ✅ |
| ID-22 | After an admin PIN reset, recovery reports that the new PIN was set | G25 | ✅ |
| CFG-01 | Without a proper PIN secret key, the API refuses to run (fails closed) | ADR-05 | ✅ |

### 2.5 Items and links (ITM): ✅ `test/api/lists.test.ts`, `test/e2e/group.spec.ts` (ITM-14)
| ID | Test | Requirement | Status |
|---|---|---|---|
| ITM-01 | Exact product: 0 or 1 link (G51) | FR-3.1a | ✅ |
| ITM-02 | Giver's choice: 0–5 links; a 6th is rejected | FR-3.1a, G8 | ✅ |
| ITM-03 | API validation matches database limits (G1–G17) with friendly errors | Glossary Part E | ✅ |
| ITM-04 | Editing an item updates its "last changed" time (drives the updated flag) | FR-5.7 | ✅ |
| ITM-05 | Star and unstar, any number of items | FR-3.5 | ✅ |
| ITM-06 | "Specific members" only allows joined members other than the owner | FR-3.2, FR-5.8 | ✅ |
| ITM-07 | Item left with no viewers is visible only to its owner, with a note | G13 interim (B-014) | ✅ |
| ITM-08 | Only the owner can edit or delete an item | FR-3.3 | ✅ |
| ITM-09 | Item order: starred first, then newest, on My list and on Everyone (G52) | FR-3.5 | ✅ |
| ITM-10 | Remove → restore at any time; delete forever only from Removed; nothing deleted automatically (G55) | FR-7.1, FR-7.2 | ✅ |
| ITM-11 | *(Withdrawn by G55)* No automatic deletion: a removed item is still there after any time; the nightly job only clears rate-limit counters | NFR-10 | ✅ |
| ITM-12 | Link rules: links optional; exact up to 1, something like this up to 5; bad addresses refused; the link is in every item view, clickable for others | FR-3.1a, G51, G17 | ✅ |
| ITM-13 | Every item change bumps the group version (refresh) | FR-4.3, ADR-07 | ✅ |
| ITM-14 | **Freshness (G50):** a change by one member shows for another within 5 s while the tab is open, and at once on a tab switch; your own change shows instantly (browser test with two people) | FR-4.3 | ✅ |

### 2.6 What each viewer sees (VIS): ✅ `test/api/lists.test.ts` (VIS-08 waits for archive, B-021) **critical: success criteria 5 and 6**; VIS-01 and VIS-02 checked against deliberate breaks
One test for each cell of glossary Part D, for each viewer role.

| ID | Test | Requirement | Status |
|---|---|---|---|
| VIS-01 | Owner never receives claim status, the claimer or purchased, for any item state | FR-3.4, NFR-5, SC-5 | ✅ |
| VIS-02 | Hidden members never receive the item, and no placeholder or count either | FR-3.2, Q13, SC-6 | ✅ |
| VIS-03 | Purchased is sent only to the claimer | FR-5.5, Q24 | ✅ |
| VIS-04 | Other members see "Claimed by <name>" and greyed out | FR-5.2 | ✅ |
| VIS-05 | Updated flag shows for the claimer after an edit, and clears once seen | FR-5.7 | ✅ |
| VIS-06 | Soft-deleted views: owner sees Deleted with Restore; others see "Deleted by owner" | FR-7.1 | ✅ |
| VIS-07 | Tombstone shown only to the claimer | FR-7.2 | ✅ |
| VIS-08 | Archived views for owner, claimer and others | FR-7.3 | 🟡 |
| VIS-09 | Who an item is shared with is sent only to its owner | Glossary B5 | ✅ |
| VIS-10 | **No response ever contains** `pin_hash`, `token_hash`, salts or other members' tokens. Scans every endpoint's output. | NFR-5 | ✅ |

### 2.7 Claims through the API (CLM): 🟡
| ID | Test | Requirement | Status |
|---|---|---|---|
| CLM-06 | Claim an available item → appears on my Claimed list | FR-5.1, FR-5.3 | ✅ |
| CLM-07 | Can't claim your own item | FR-5 | ✅ |
| CLM-08 | Claiming a hidden item → 404, so its existence isn't revealed | FR-3.2 | ✅ |
| CLM-09 | Can't claim deleted or archived items | FR-7.1, FR-7.3 | ✅ |
| CLM-10 | Unclaim → item available again | FR-5.4 | ✅ |
| CLM-11 | Mark purchased, then unmark | FR-5.5 | ✅ |
| CLM-12 | Claimed list sorted by recipient name | FR-5.3 | ✅ |
| CLM-13 | Simultaneous claims through the API → one succeeds, the other gets a friendly "already claimed" | NFR-2 | ✅ |

### 2.8 Fair share (FS): 🟡 initial logic, tuned in PR-003
| ID | Test | Requirement | Status |
|---|---|---|---|
| FS-01 | **Threshold (G45):** warning at 3 of 5, 6 of 10, 4 of 6; none at 2 of 5, 5 of 10, or on lists of 4 or fewer | FR-6.3 | ✅ |
| FS-02 | Removed items and off-list gifts don't count towards the 5 or the share | FR-6.3, PR-008 | ✅ |
| FS-03 | Warning shown on **every** claim that breaches, not just the first | FR-6.4, Q29 | ✅ |
| FS-04 | "Claim anyway" proceeds and records the override | FR-6.4 | ✅ |
| FS-05 | *(Superseded by G45: waiting givers no longer counted.)* | — | — |
| FS-06 | Nudge on the Claimed list appears and clears as conditions change | FR-6.5 | ✅ |
| FS-07 | The recipient never receives fair-share information | FR-6.6 | ✅ |
| FS-08 | *(Superseded by G45: the buffer no longer applies.)* The three threshold settings (5, 3, 60%) are read from configuration | G45 | 🟡 |

### 2.9 Delete, archive and restore (LIF): ✅ LIF-01 to LIF-03 (`test/api/lists.test.ts`); archive LIF-07 to LIF-11 wait for B-021
| ID | Test | Requirement | Status |
|---|---|---|---|
| LIF-01 | Soft delete → Deleted section; claim kept | FR-7.1 | ✅ |
| LIF-02 | Restore (any time) → active, claim intact | FR-7.1, G55 | ✅ |
| LIF-03 | Owner's permanent delete → gone for everyone; claimer gets a tombstone | FR-7.2 | ✅ |
| LIF-04 | *(Superseded by G55: no purge.)* | — | — |
| LIF-05 | *(Superseded by G55.)* | — | — |
| LIF-06 | *(Superseded by G55.)* | — | — |
| LIF-07 | Archive is all-or-nothing: a failure part-way changes nothing | NFR-11 | 🟡 |
| LIF-08 | **Archive then restore → every item and claim exactly as before** | FR-7.4, SC-9 | 🟡 |
| LIF-09 | Deleted items keep their remaining days through archive and restore | FR-7.3 | 🟡 |
| LIF-10 | Re-add an archived item → new, unclaimed copy | FR-7.3, Q30 | 🟡 |
| LIF-11 | Restore after a re-add keeps both copies | FR-7.4 | 🟡 |
| LIF-12 | Removing a member: items deleted (with tombstones for others' claims), claims released, tokens revoked | FR-2.3 | 🟡 |

### 2.10 Admin protocol (ADM): ✅ `test/api/admin.test.ts` (ADR-17, `ADMIN_PROTOCOL.md`)
| ID | Test | Requirement | Status |
|---|---|---|---|
| ADM-01 | Admin endpoints need the right admin key; with no key (or one under 32 characters) configured they're all off (503); a member's cookie grants nothing | NFR-7, AP-10 | ✅ |
| ADM-02 | 10 wrong keys from one network block it for the window, even with the right key | NFR-7 | ✅ |
| ADM-03 | `group.create` → code in the right format (G2), invite link, `created_via = admin`; the code works on the Join screen | FR-2.1, G2 | ✅ |
| ADM-04 | `member.add` adds people as not joined yet, who can then join by name; duplicate names refused at plan time; group version goes up | FR-2.2 | ✅ |
| ADM-05 | `member.remove`: items, links and claims on them deleted, tombstones for other claimers, their own claims released (`claimer_removed`), tokens revoked, name reusable (covers LIF-12) | FR-2.3, G12 | ✅ |
| ADM-06 | `member.resetPin`: PIN and hint cleared, lock lifted, signed out everywhere; refused for someone who hasn't joined | FR-2.6, G5 | ✅ |
| ADM-07 | `request.approve` / `request.decline`; the `expect` guard refuses the wrong request; the approved requester is moved in by the waiting screen; a decided request can't be decided again | FR-2.4, FR-1.2, AP-9 | ✅ |
| ADM-08 | Archive and restore through the protocol (see LIF-07–LIF-09) | FR-2.8 | 🟡 protocol 1.2, after items exist |
| ADM-09 | `group.setFairShare` within 0.5–3; anything else refused | G3, G36 | ✅ |
| ADM-10 | Planning writes nothing except the stored plan | AP-1, AP-2 | ✅ |
| ADM-11 | All or nothing: a change landing between apply's checks and its batch makes the guard fail and rolls back every statement | AP-4 | ✅ (checked against a deliberate break) |
| ADM-12 | A plan is refused (`plan_stale`) if someone joined after it was made; planning again works; the old plan is `plan_superseded` | AP-3, AP-6 | ✅ |
| ADM-13 | A change set is applied once; applying again replays the result; a used ID can't be planned again; a racing second apply fails inside its batch | AP-5 | ✅ (checked against a deliberate break) |
| ADM-14 | The audit log records each change set, with no codes, PINs, hints or the key | AP-8 | ✅ |
| ADM-15 | Read endpoints: requests, groups (codes, invite links, counts), one group's people with states (joined, not joined yet, locked, PIN reset); no PIN or token data | FR-2 | ✅ |
| ADM-16 | Strict checking: protocol version, change ID, unknown ops and fields, currency, lengths, missing `expect`, bad or reused `@ref`, unknown group | AP-7 | ✅ |
| ADM-17 | Plans expire after 24 hours; applying an unknown plan is 404 | AP-6 | ✅ |
| ADM-18 | An unexpected error shows its detail only to a caller who passed the admin key, never in prod (BUG-008 diagnostics) | NFR-7 | ✅ |
| ADM-19 | `member.add` `"as": "joined"` (1.1 only): joined with no PIN, listed on the Join screen as signed in before; the first PIN entered becomes theirs; a wrong PIN after that is refused | G42 | ✅ |
| ADM-21 | **Prod joining rule (G47):** on prod, `member.add` `"as": "joined"` is refused and nothing is stored; the normal add (not joined yet) works | FR-1.12 | ✅ (checked against a deliberate break) |
| ADM-20 | `joined_via` is recorded correctly on every path (self-join, added name, approved request, admin bypass) and isn't changed by a first PIN or a reset | G42, glossary C2 | ✅ |

### 2.10a Dev review comments (REV): ✅ `test/api/review.test.ts`, `test/e2e/review.spec.ts` (DEV_REVIEW.md §3)
| ID | Test | Requirement | Status |
|---|---|---|---|
| REV-01 | The tool is off (404, like an unknown path) unless `REVIEW_TOOL` is `on`, and always off on prod | G40, DR rules | ✅ (checked against a deliberate break) |
| REV-02 | A comment saves what was tapped; the group code is removed from the address and only the pop-up and item are kept from its query; fields are validated; the CSRF rule applies | G40, NFR-3 | ✅ |
| REV-03 | My comments shows only mine; a signed-in member sees theirs from any browser, with their name | G40 | ✅ |
| REV-04 | The engineer resolves through admin protocol 1.1 (1.0 refused); the reviewer sees Re-check, then confirms; nobody else can confirm | DR-1, DR-3, AP-2 | ✅ |
| REV-05 | Still not right re-opens with the history kept; a plan made before a change to the comment is stale | DR-3, AP-3 | ✅ |
| REV-06 | Only my open comments can be deleted | DR-1 | ✅ |
| REV-07 | Comments are rate-limited per network | — | ✅ |
| REV-08 | In the browser: tap an element, the tapped button isn't pressed, its C- ID is captured, a global comment is sent (phone and desktop) | G40 | ✅ |
| REV-09 | Whole-screen comments; the re-check count and Confirmed; no sideways scroll with the panel open | G40, NFR-1 | ✅ |
| REV-10 | No Comment button where the tool is off | G40 | ✅ |
| REV-11 | **Review changes** walkthrough: goes to each resolved comment's screen, points at the element, shows comment and resolution; Confirmed and Still not right (re-open with a reason); says when the text is no longer on screen; "All reviewed" at the end | DR-3 | ✅ |
| REV-12 | Round P5 C5/C6: the tester theme switch cycles Device → Light → Dark, is remembered after reload and doesn't overlap Comment; on a 1398 px screen the panel sits down the right edge beside the app | DEV_REVIEW §3 | ✅ |
| REV-13 | Round P5 C6: on a phone the panel stays a bottom sheet, no sideways scroll | DEV_REVIEW §3 | ✅ |

### 2.10b Sections 2–4 preview screens (GRP): retired 2026-12-02 with the preview (G49). Replaced by the real tests: `test/api/lists.test.ts` and UI-25 to UI-28 below
Placeholder screens with browser-only preview data, for TPM comments. They don't replace the planned ITM, VIS, CLM, FS, LIF and DSH tests, which come with the real build.
| ID | Test | Status |
|---|---|---|
| GRP-01 | My list: empty state; add an item with its checks (title, link or description, at least one person for "only these people"); who can see it; star; remove (no time limit), restore; Last season hidden for now (P4-4, logic kept for archive) | retired (preview removed) |
| GRP-02 | Everyone (one card per joined person), item details, "I'll get this", fair-share warning at the G45 threshold (Cancel and Get it anyway; none below it), item pop-up from My claims, collapse/expand, someone was faster; My claims (nudge, Updated and Got it, Bought, I'm not getting this, note for an item deleted for good); Invite link; People; no sideways scroll | retired (preview removed) |
| GRP-03 | Preview data stays in this browser (kept on reload, not seen by another member's browser) and Reset preview starts again | retired (preview removed) |
| GRP-06 | TPM comments round P3: photo option on off-list gifts (shared control), no photo heading, bought items grouped below the claimed ones and moved there when ticked, with a gliding animation that's skipped under reduced motion (P3-6) | retired (preview removed) |
| GRP-07 | TPM comments round P4: no list pictures on Everyone and My claims; gift icon in the pop-up when there is no photo; person names stay 20 px (P4-3 reverted); item blocks with a 4 px teal left bar | retired (preview removed) |
| GRP-08 | Preview sample data: off in builds deployed to dev (the preview starts empty, and samples saved by earlier versions are removed while people's own items stay); on locally and in the prototype for tests and scenarios | retired (preview removed) |
| GRP-05 | TPM comments P2-8, P2-9: add a photo (shown on the item, kept after reload, shrunk to JPEG; non-pictures refused; change and remove); purchase details start empty with example text | retired (preview removed) |
| GRP-04 | TPM comments rounds P1–P2 (off-list gifts added from My claims for every person; "Are you sure?" with Yes/No): picture spot; centred item details with more details; off-list gift (only the giver sees it; stopping deletes it after asking); purchase details (amount check, summary); count by each name; nudge below the items; confirm before un-getting something bought; names ending in "s" | retired (preview removed) |
### 2.10c Off-list gifts (v1) and deferred candidates
OFF tests are **v1** (FR-5.9, built with Section 3). BUY and PHO are **after v1** (B-018, B-019); kept here for when they're picked up.
| ID | Test | Requirement | Status |
|---|---|---|---|
| OFF-01 | An off-list gift is returned only to its creator: never to the person it's for, never to other members (API) | PR-008, NFR-5 | ✅ |
| OFF-02 | Off-list gifts don't count for fair share; stopping one deletes it | PR-008, G45 | ✅ |
| OFF-03 | Round P5 C2: only the giver edits an off-list gift's name, link and notes (`PATCH /api/offlist/:id`); the person it's for and others get 404 and never see it; same checks as adding; no group refresh; normal items can't be edited through it. Proven by breaking the giver check (test fails) | PR-008, C2 | ✅ |
| BUY-01 *(after v1)* | Purchase details are returned only to the claimer; amount stored as smallest unit + currency (G16) | PR-009, FR-5.5 | 🟡 |
| BUY-02 *(after v1)* | Releasing a claim removes its details, after the confirmation | PR-009, FR-5.4 | 🟡 |
| PHO-01 *(after v1)* | A photo follows its item's visibility; location data removed; deleted with the item | PR-010, NFR-5, FR-7.2 | 🟡 |
| PHO-02 *(after v1)* | Non-picture and oversized files refused; large photos shrunk | PR-010 | 🟡 |

### 2.10d Set-up, sign out and PIN reset (SET, PPL, OUT, RST): ✅ `test/api/account.test.ts` (UI_INTERACTION_MAPS §7)
| ID | Test | Status |
|---|---|---|
| SET-01 | The code is shown to the requester at once and on their Waiting screen; no other browser sees it | ✅ |
| SET-02, SET-03 | Before approval the code says "waiting"; after approval it's the group's code and code + name + PIN gets in on another device | ✅ |
| SET-04 | A declined request's code never works and never becomes a group's code | ✅ |
| SET-05 | Codes never clash with groups or other reserved codes | ✅ |
| PPL-01 | Only the creator adds names; members, strangers and members of admin-made groups get 404 | ✅ |
| PPL-02, PPL-04, PPL-06 | Names saved "Not joined yet", empty boxes ignored, version bumped; a named person makes their own PIN (`joined_via = pin`, G47) | ✅ |
| PPL-03 | Names already in the group, typed twice or too long are refused with the box's index; nothing saved | ✅ |
| OUT-01 to OUT-03 | Sign out revokes only this browser; other devices stay in; code + PIN get back in; needs the group cookie | ✅ |
| RST-01, RST-02 | A: a signed-in device sets a new PIN (works everywhere, others stay signed in); the code alone can't | ✅ |
| RST-03, RST-04 | B: a request is tied to this browser; one open request per person; status only for the asking browser; listed for the admin | ✅ |
| RST-05, RST-06 | **After approval only the asking browser can create the new PIN; a stranger with code + name gets "didn't match"** (checked against a deliberate break) | ✅ |
| RST-07 | Declined: PIN unchanged, the asking device is told | ✅ |
| RST-08 | A reset with no in-app request works as before | ✅ |
| RST-09 | Asking needs a real code and a joined name; network limit (429) | ✅ |
| RST-10 | `pinreset.decline` needs protocol 1.2 and a waiting request | ✅ |

### 2.11 Dashboard (DSH): ✅ `test/api/lists.test.ts`
| ID | Test | Requirement | Status |
|---|---|---|---|
| DSH-01 | Dashboard lists other members' visible items, grouped by member | FR-4.1 | ✅ |
| DSH-02 | Group version increases on every change | FR-4.3 | ✅ |
| DSH-03 | Version check reads a single row (CPU and row budget) | ADR-07 | ✅ |

### 2.12 Auto-fill (AF): 🟡 PR-002
| ID | Test | Requirement | Status |
|---|---|---|---|
| AF-01 | Extract name, price, currency and image from Open Graph tags (saved sample page) | FR-3.1b | 🟡 |
| AF-02 | Extract from schema.org Product/Offer JSON-LD (saved sample page) | FR-3.1b | 🟡 |
| AF-03 | Blocked: non-https, IP-address hosts, our own host, `http://` links | ADR-08, G17 | 🟡 |
| AF-04 | 5 s timeout, 2 MB cap, at most 3 redirects | ADR-08 | 🟡 |
| AF-05 | Fields the owner edited are never overwritten | FR-3.1b | 🟡 |
| AF-06 | Auto-fill failure → the item still saves and the status shows `failed` | FR-3.1b | 🟡 |
| AF-07 | Real retailer sample: success rate by category | PR-002 | 🔒 AR-03 |

### 2.12a Screens, Section 1: Getting in (UI): ✅ `test/e2e/getting-in.spec.ts`, `test/ui/copy.test.ts`
Runs on a phone (Pixel 7) and, for tests tagged `@desktop`, also desktop Chrome, against a throwaway local database.

| ID | Test | Requirement | Status |
|---|---|---|---|
| UI-01 | Home: a valid code opens Join with the group name (phone + desktop) | T-02 | ✅ |
| UI-02 | Home: invalid code → error, focus kept on the box (phone + desktop) | T-02 | ✅ |
| UI-03 | `/j/<code>` opens Join; an already-joined browser goes straight in | T-01, FR-1.10 | ✅ |
| UI-04 | Join as a new person → inside the group with the welcome message, in under 2 minutes (phone + desktop) | T-03, SC-2 | ✅ |
| UI-05 | Choose a pre-added name in the "Have you already been added?" dropdown → joins as that person; the name box hides | T-04, FR-2.2 | ✅ |
| UI-15 | The dropdown lists everyone in the group; joined names lead to Enter your PIN, added names to Create a PIN; an empty group pre-chooses "No, I'm new here" (round 3) | FR-2.2, G32, G33 | ✅ |
| UI-16 | PIN boxes show the numbers as typed; exactly 4 boxes | FR-1.4 | ✅ |
| UI-17 | Hint can't contain the PIN; "Show my hint" after choosing your name; "You didn't set a hint" otherwise | G29 | ✅ |
| UI-18 | Home has no heading, intro or card title (review round 1); since G57 the "Gift Lists" wordmark shows once, as text, not a heading | R1-1, G57 | ✅ |
| UI-19 | PIN match checked the moment the 4th number is typed, on Join and Start a group; "PINs match." shown | GR-3, R2-1 | ✅ |
| UI-20 | Join is answered in order: dropdown first (error if skipped), then name for new people only, then the PIN block | GR-2, GR-7 | ✅ |
| UI-22 | "I don't have a PIN yet" explains, switches to a new name, refuses the same name again, and joins as "Alex B" (round 3) | FR-1.7, FR-1.11 | ✅ |
| UI-23 | "I can't remember my PIN" shows the hint and says to ask the organiser (round 3) | FR-1.7 | ✅ |
| UI-24 | Dark mode: outline buttons have a visible surface and border (global flag, round 3) | R3-1 | ✅ |
| UI-25 | My list for real: empty state; every mistake under its field; exact item with a link shown by site name; something like this with 3 links and a description; only these people; starring moves to the top; edit; saved after reload (SC-20 to SC-24, SC-27) | FR-3, G51, G52 | ✅ |
| UI-26 | Remove → Removed → Restore; Delete forever after the question; the giver sees "Removed by" and keeps a note (SC-25, SC-26, SC-35) | FR-7.1, FR-7.2, G53 | ✅ |
| UI-27 | Everyone: order and links, hidden items absent, I'll get this, someone faster, fair-share warning with Cancel and Get it anyway, pop-up with gift icon, reminder (SC-28 to SC-32) | FR-4, FR-5, FR-6, G45 | ✅ |
| UI-28 | My claims: Bought grouping and count, "Are you sure?", Updated and Got it, off-list gift only for the giver and deleted when stopped (SC-33, SC-34, SC-36) | FR-5.3 to FR-5.9 | ✅ |
| UI-32 | Code given when asking for a group; "waiting for approval" before approval (Home and invite link); code + name + PIN on another device after (§7.1) | §7.1, S-1 | ✅ |
| UI-33 | Creator asked to add names (5 boxes, Add more, duplicate error), Next → Share the link; a named person picks their name and makes a PIN; non-creators don't see Add people (§7.2) | §7.2, G47 | ✅ |
| UI-34 | Sign out on this device, with the code in the question; back in with code + PIN; "Not now" isn't asked again (§7.3) | §7.3 | ✅ |
| UI-35 | Set a new PIN on a signed-in device; works on another device (§7.4 A) | §7.4 | ✅ |
| UI-36 | Ask for a PIN reset from a new device; a stranger can't use the reset; the asking device creates the new PIN (§7.4 B) | §7.4, S-2 | ✅ |
| UI-37 | BUG-013: a tap outside Add item keeps it open with everything typed; Escape or the X with something typed asks "Discard what you typed?" (Keep editing focused; Escape keeps editing); an untouched form closes without asking; Discard discards | GR-10, BUG-013 | ✅ |
| UI-38 | BUG-014: on Everyone and My claims a tap anywhere on someone else's item block opens its details (part of UI-27); the block's own links and buttons (I'll get this, Bought, links) do only their own job; the title is still a button for keyboard users | GR-9, FR-4.4, BUG-014 | ✅ |
| UI-39 | Round P5 C1 (re-opened): the link reads "Add secret item for {name} (only visible to you)"; the form is "Secret item for {name}" (in UI-28) | C1 | ✅ |
| UI-40 | Round P5 C2/C3: a secret item shows "Only you can see this item" on My claims and Everyone; the giver edits it from its pop-up; others never see it; the pop-up's gift icon is small (≤ 48 px) (in UI-28) | C2, C3 | ✅ |
| UI-41 | Round P5 C4: item names use the app's teal (in UI-27) | GR-9, C4 | ✅ |
| UI-31 | Brand theme (G57) in light and dark: teal wordmark in the Fraunces font served by the app (AR-11), teal pill buttons at least 48 px tall on Home | G57, NFR-1 | ✅ |
| UI-21 | Every dropdown uses the phone's own picker; the old sign-in address opens the same Join screen | GR-4 | ✅ |

### 2.12b Prototype scenario walkthroughs (PROTO): ✅ `test/e2e/prototype.spec.ts`
Each test builds the clickable prototype and walks one scenario **exactly as its card's steps describe**, so a card and its screens can't drift apart (TPM review round 2). Part of `npm run verify` as ENV-11.

| ID | Scenario | Status |
|---|---|---|
| PROTO-00 | All 36 cards show how the person arrives and what the browser knows, and open a start screen | ✅ |
| PROTO-01 to PROTO-10, PROTO-12, PROTO-15 | SC-01 to SC-10, SC-12 and SC-13, one test each (SC-11 moved to the backlog in round 3) | ✅ |
| PROTO-20 to PROTO-37 | SC-20 to SC-37 (My list, Everyone, My claims), one test each, walked exactly as each card says, including the "Others in the group" buttons | ✅ |
| PROTO-38 to PROTO-43 | SC-38 to SC-43 (set-up, sign out, PIN reset), one test each, including the organiser's Approve PIN reset button | ✅ |
| PROTO-13 | "Works as expected" shows a green check and counts toward "N of 36 working"; "Needs changes" removes it | ✅ |
| PROTO-14 | A global change on one screen appears in every scenario that shows that screen and no others; a scenario-only flag stays put | ✅ |
| UI-06 | A new person typing a name already in the group is asked "Is that you?"; "Yes, that's me" leads to Enter your PIN (round 3) | FR-1.11 | ✅ |
| UI-07 | PINs that don't match are caught before sending (confirmed by a deliberate break) | G24 | ✅ |
| UI-08 | Sign back in on a second browser by choosing your own name in the dropdown (round 3) | T-05, SC-3 | ✅ |
| UI-09 | Wrong PIN shows the message and the two help buttons; the 5th wrong PIN locks the name and disables Sign in | T-05, S-02 | ✅ |
| UI-10 | Request a group → waiting (also after coming back) → approved → moved in | T-06, T-07 | ✅ |
| UI-11 | Declined → message → "Send a new request" | T-08 | ✅ |
| UI-12 | 360 px wide: no sideways scrolling on any Section 1 screen (found BUG-003) | NFR-1 | ✅ |
| UI-13 | **Every C- wording ID in UI_INTERACTION_MAPS.md matches `copy.ts` exactly, both ways** | Doc and UI stay in sync | ✅ |
| UI-14 | Keyboard only: Tab and Enter complete the join; errors are announced | Accessibility | ✅ |

**Review screenshots:** `npm run screens` regenerates `docs/screens/section-1/*.png` (18 screens and states, light and dark).

### 2.13 End-to-end in a browser (E2E): 🟡 Playwright, phone and desktop sizes
| ID | Journey | Status |
|---|---|---|
| E2E-01 | Open an invite link on a phone → join → add the first item in under 2 minutes (SC-2) | 🟡 |
| E2E-02 | Add Exact product and Giver's choice items with links | 🟡 |
| E2E-03 | Claim an item → greyed out for a third member, invisible to the owner | 🟡 |
| E2E-04 | Recover identity in a second browser with name and PIN (SC-3) | 🟡 |
| E2E-05 | Group request → admin approves → requester moved in automatically | 🟡 |
| E2E-06 | Fair-share warning appears and "Claim anyway" works | 🟡 |
| E2E-07 | Admin archive and restore | 🟡 |
| E2E-08 | No sideways scrolling at 360 px phone width (NFR-1) | 🟡 |

### 2.14 Scenario suites
| Suite | Scenarios | Where defined | Status |
|---|---|---|---|
| PR-001 | Partial claims, scenarios 1–5 | PR_TRACKER.md | 🟡 (feature not in v1) |
| PR-002 | Auto-fill experiment, scenarios 1–4 | PR_TRACKER.md | 🟡 / 🔒 AR-03 |
| PR-003 | Fair-share tuning, scenarios 1–8 | PR_TRACKER.md | 🟡 |

### 2.15 Cloudflare dev environment (DEV): 🔒 AR-01
| ID | Test | Status |
|---|---|---|
| DEV-01 | Migrations apply to the remote dev D1 | ✅ 2026-11-21 |
| DEV-02 | Foreign keys enforced on real D1 (repeat of SCH-01) | ✅ 2026-11-21 |
| DEV-03 | Health check, `/j/`, 404 and cross-site block on `*.workers.dev` (repeat of ENV-07–09) | ✅ 2026-11-21 |
| DEV-04 | Admin endpoints on dev: off without a key (503); with it, reads, plan → apply, stale plan refused, replay (wrong-key 401 can't be sent through the session proxy; covered by ADM-01) | ✅ 2026-11-21 / 2026-12-01 |
| DEV-05 | Key Section 1 journeys in a phone browser against dev (SC-01, SC-05, SC-13, 360 px, dark mode) | ✅ partly, 2026-11-21 (later sections pending) |
| DEV-08 | Group request → approved → moved in, against dev | ✅ 2026-11-21 |
| DEV-06 | CPU time per request under the Free plan's 10 ms (except auto-fill) | 🔒 |
| DEV-07 | Nightly job runs on schedule | 🔒 |

### 2.16 User acceptance (UAT): TPM, on dev
A checklist will be published before the dev deploy. It covers each success criterion (brief §9) step by step, on your own phone and laptop.

### 2.16a Test and beta with real data (G41)
How we test the app with the TPM's real group ("Christmas List BETA" on dev), first alone, then with family. Each workaround is logged as a PR to resolve properly before prod (REL-09).

**Phase T: test (now; the TPM only, nobody invited)**
1. The TPM tells the engineer who's in the group. The engineer plans adding them **already joined, with no PIN yet** (`member.add` `"as": "joined"`, G42, W4/PR-007), and the TPM approves it on an approval card. They can be chosen for items and count for fair share straight away.
2. The TPM uses the app as themself and leaves feedback with the **Comment** button (DEV_REVIEW.md).
3. **To see what someone else sees** (for example "only these people" items, claims, fair share), the TPM opens a **separate private window or browser profile** (W3, PR-006), opens the invite link, chooses that person's name and enters the **default PIN once**; it becomes their PIN. After that, that name signs in with the default PIN. *(W2, PR-005: test activity under a real person's name.)*
4. The default PIN is agreed between the TPM and the family. **It's never written in the repo, the docs or the chat.**

**Before beta: readiness checklist**
| ID | Check |
|---|---|
| BETA-01 | Everything the TPM did while signed in as someone else is undone in the app as that person: test claims released, test items removed, "bought" marks cleared. *(Until PR-005, there's no bulk clean-up.)* |
| BETA-02 | Every person the TPM signed in as has their PIN **reset** through the admin protocol (`member.resetPin`, approval card). This signs the TPM's test windows out, and the next PIN that person enters becomes theirs. |
| BETA-03 | The admin `group` view shows each person as *Joined, no PIN yet* or *PIN reset, waiting* (or *Not joined yet*), with no devices signed in, except the TPM's own. |
| BETA-04 | Open review comments are triaged: anything that would confuse family is fixed or knowingly deferred. |
| BETA-05 | The TPM has sent family the instructions below. |

**Phase B: beta (family on dev)**
1. The TPM sends each person the group's invite link and the default PIN, outside the app. *(W1, PR-004: a shared default PIN.)*
2. Each person opens the link, chooses their name under "Have you already been added?", and enters the default PIN:
   - everyone added already joined (G42), whether or not the TPM played them in test (BETA-02 resets those): **Enter your PIN** once, then **Sign in**. The app says the PIN they entered is now their PIN (wording to fix in PR-007);
   - anyone added later as not joined yet: **Create a PIN** and **Enter your PIN again**, using the default PIN both times, then **Join**.
3. Feedback from family comes to the TPM, who records it with the Comment button. Family don't need to use it.
4. **Known beta risks, accepted for now:** anyone in the group who knows the default PIN can sign in as anyone who hasn't changed it, see what they see and act in their name, and nobody can change their PIN yet (PR-004). Dev also has the 4-digit PIN limit (G30) and open BUG-008. Beta data is real (G38): never in the repo, never wiped without the TPM's go-ahead.

**Exit:** prod needs PR-004 to PR-007 resolved, or each explicitly accepted by the TPM (REL-09), and the **prod joining rule** (REL-10, FR-1.12): on prod nobody is added already joined (the server refuses it) and nobody is given a default PIN; each person opens the link or enters the code, chooses their name and creates their own PIN.

### 2.17 Release gate (REL): before prod
| ID | Item |
|---|---|
| REL-01 | All automated tests pass; `npm audit` clean |
| REL-02 | UAT signed off by TPM |
| REL-03 | Cloudflare account upgraded to Workers Paid (ADR-02) |
| REL-04 | Prod secrets set (separate `PIN_PEPPER`, separate `ADMIN_KEY`, ADR-17) |
| REL-05 | Database export taken; restore procedure tested on dev |
| REL-06 | Prod deploy go-ahead from TPM (AR-07) |
| REL-07 | **Data checkpoint (G39):** the TPM chooses to start prod empty, or to promote the dev data through a reviewed promotion plan (PINs set again, new codes, export first). Review comments are never copied to prod (DEV_REVIEW.md §1a). See DEV_REVIEW.md §2. |
| REL-08 | **Dev review comments (G40)** (`npm run admin -- comments open` and `… recheck` both empty): no comment open or awaiting re-check; every comment Done (confirmed by the TPM) or Won't fix (agreed). See DEV_REVIEW.md §1. |
| REL-09 | **Workarounds resolved (G41, G42):** PR-004 (personal PINs), PR-005 (testing as others), PR-006 (switch person / sign out), PR-007 (added already joined) are accepted into v1 and built, or each explicitly accepted as-is by the TPM. In particular, nobody on prod may share a default PIN. |
| REL-10 | **Prod joining rule (G47, FR-1.12):** on prod, a new browser joins only by link or code → choosing a name → creating its own PIN (UI-04, UI-05, ADM-21); no `joined_via = admin` members exist; `REVIEW_TOOL` isn't set; nobody has been told a default PIN. |
| REL-11 | **MVP complete (G56):** every MVP feature M1–M14 in MVP.md is built and passing, and every open question MVP-Q1 to Q6 is decided. |
| REL-12 | **Prod config is safe** (`test/schema/prodConfig.test.ts`): `wrangler.prod.jsonc` is APP_ENV prod with its own Worker and database, never sets REVIEW_TOOL, matches dev's app settings otherwise; `npm run deploy:prod` is refused unless `PROD_GO_AHEAD` names a push whose REL-06 is ✅ in RELEASES.md and the prod database exists (`scripts/prod-guard.mjs`). |

---

## 3. Requirements coverage

Every requirement must map to at least one test before v1 ships.

| Requirement | Tests |
|---|---|
| FR-1 Groups and access | ID-01–ID-26, REQ-01–05, ENV-08, SCH-02–08, UI-01–UI-24, UI-31 (brand theme, G57); FR-1.12 prod joining rule: ADM-21, REL-10 |
| FR-2 Admin | ADM-01–17, LIF-12, REQ-03–04 |
| FR-3 My list | ITM-01–08, SCH-09–16, AF-01–07 |
| FR-4 Dashboard | DSH-01–03, VIS-01–10; FR-4.4/4.5 in the preview: GRP-02, GRP-04 |
| FR-5 Claiming | CLM-01–13, VIS-03–05; FR-5.3/5.4 in the preview: GRP-02, GRP-04 |
| FR-6 Fair share | FS-01–04, FS-06–08 (G45), PR-003; shown in the preview: GRP-02 |
| FR-5.9 Off-list gifts | OFF-01–02 (planned); preview: GRP-04, GRP-06, GRP-07, GRP-08 |
| FR-7 Delete, archive, restore | LIF-01–12, SCH-10–11, SCH-17, VIS-06–08 |
| NFR-1 Mobile | E2E-08 |
| NFR-2 Atomic claims | CLM-01–05, CLM-13 |
| NFR-3 Code protection | SCH-03, ID-02, ID-13a–c, ID-14 |
| NFR-4 PIN security | ID-06–12 |
| NFR-5 Server enforcement | VIS-01–10 |
| NFR-6 Minimal personal data | VIS-10, ID-15 |
| NFR-7 Admin credential (admin key) | ADM-01–02, DEV-04 |
| NFR-8 Environments | ENV-*, DEV-*, REL-* |
| NFR-9 Advisory fair share | FS-01–04, PR-003 scenario 8 |
| NFR-10 No automatic deletion (G55) | ITM-10, ITM-11, DEV-07 (rate-limit clean-up) |
| NFR-11 All-or-nothing archive | LIF-07–08 |

### Success criteria (brief §9) → tests
| # | Criterion | Tests |
|---|---|---|
| 1 | Admin creates a group in under 1 minute | ADM-03, UAT |
| 2 | Join and add first item in under 2 minutes | E2E-01, UAT |
| 3 | Recover identity on a second device | **ID-07 ✅**, E2E-04 |
| 4 | No double claims, even when simultaneous | **CLM-04 ✅**, CLM-13 |
| 5 | Owner never receives claim info | VIS-01, E2E-03 |
| 6 | Hidden items never sent to excluded members | VIS-02, CLM-08 |
| 7 | Fair-share warning always shown on breach | FS-01–03 |
| 8 | Restore any time; delete forever only by the owner, with tombstones (G55) | LIF-01–03, ITM-10 |
| 9 | Archive then restore returns the exact prior state | LIF-08 |
| 10 | Dev/test pass and TPM review before prod | REL-01–06 |

---

## 4. Progress summary

| Area | Total | ✅ Passing | 🟡 Planned | 🔒 Blocked |
|---|---|---|---|---|
| ENV | 11 | 11 | 0 | 0 |
| Schema (SMK/SCH/CLM-01–05) | 24 | 24 | 0 | 0 |
| ID (identity) + CFG | 28 | 28 | 0 | 0 |
| REQ (group requests) | 8 | 8 | 0 | 0 |
| UI, Section 1 | 24 | 24 | 0 | 0 |
| PROTO (prototype walkthroughs) | 15 | 15 | 0 | 0 |
| ADM (admin protocol) | 21 | 20 | 1 | 0 |
| REV (dev review comments) | 11 | 11 | 0 | 0 |
| GRP (preview screens) + ID-26 | 7 | 7 | 0 | 0 |
| OFF / BUY / PHO (candidates) | 6 | 0 | 6 | 0 |
| ITM / VIS / CLM-API / FS / LIF / DSH | 55 | 0 | 55 | 0 |
| AF | 7 | 0 | 6 | 1 |
| E2E | 8 | 0 | 8 | 0 |
| DEV | 7 | 1 | 0 | 6 |
| **Total automated** | **232** | **149** | **76** | **7** |

*This table is updated by hand whenever tests move between states. Per-run results come from TEST_RESULTS.md.*
