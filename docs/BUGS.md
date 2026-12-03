# Bug Tracker

| | |
|---|---|
| **Last updated** | 2026-12-03 |

**Severity:** `S1` blocks testing or loses data · `S2` major feature broken · `S3` minor problem or has a workaround · `S4` cosmetic

**Status:** `open` → `in-progress` → `fixed` (in dev) → `verified` (TPM or tests confirm) · `wontfix` · `duplicate`

**Environment:** `dev` / `test` / `prod`

| ID | Title | Severity | Status | Env | Found | Fixed in | Notes |
|---|---|---|---|---|---|---|---|
| BUG-014 | **Prod: on someone else's items (Everyone, My claims), only the item's name opens the details pop-up**; a tap elsewhere on the block does nothing. Expected (TPM): a tap anywhere on the block opens it. | S3 | verified (TPM, 2026-12-03); prod with prod-push2 | prod | 2026-12-03, TPM | dev version `a885713c` | The whole block opens the details, except its own links and buttons; the name is still a button for keyboard users. GR-9 updated, test UI-38 (in UI-27). Verified by the TPM on dev (test group), 2026-12-03. |
| BUG-013 | **Prod: tapping outside the Add item sheet closes it and loses everything typed.** The sheet closes on any tap on the dimmed background (and on Esc) with no warning, so a half-filled item is gone. Same pattern on every form sheet: Edit item, off-list gift, Add people, Set a new PIN (`Sheet` in `src/web/screens/Group.tsx` closes on backdrop click). | S2 | verified (TPM, 2026-12-03); prod with prod-push2 | prod | 2026-12-02, TPM | dev version `494e27ef` | **TPM chose "lock + confirm" (2026-12-02):** a form (Add / Edit item, off-list gift, Add people, Set a new PIN) no longer closes on a tap outside; the X or Esc with something typed asks "Discard what you typed?" (Keep editing / Discard); an untouched form closes at once. GR-10, C-SHEET-02 to 05, test UI-37. Waiting for the TPM's re-check on dev. |
| BUG-012 | **Prod: no way to add a photo to a new item in My list.** Add item has no "Add a photo" option, so items show only the placeholder picture. The dev preview screens had it; the real screens built for prod-push1 left it out because item photos were deferred after v1 (G48, PR-010, backlog B-019) and need file storage (Cloudflare R2, AR-10). The TPM reports it as a bug on prod. | S3 | open (to be resolved) | prod | 2026-12-02, TPM | — | Resolution path: build B-019 (R2 bucket and access request AR-10, an ADR, upload/change/remove on items and off-list gifts, photos follow item visibility, location data stripped), review on dev, then ship in prod-push2. Workaround: none (link and placeholder picture only). |
| BUG-001 | 6 high-severity npm audit advisories in `@cloudflare/vitest-pool-workers` dependencies | S2 | verified | local | 2026-11-21, engineer | Setup commit | Package removed (ADR-13). `npm audit` reports 0 vulnerabilities. Dev tool only, never shipped. |
| BUG-010 | `npm audit` started failing (ENV-02): a new high-severity advisory for `ws` ≤ 8.22.2 (GHSA-37g9-w4hg-h9qr, memory exhaustion through automatic pong replies), pulled in by wrangler, miniflare and the Cloudflare Vite plugin. Local development tooling only; `ws` isn't part of the deployed Worker. | S3 | fixed | local | 2026-12-01, engineer, verify | Review round P1 commit | Pinned `ws` to **8.23.0** with an npm `overrides` entry: the first fixed version, published 2026-11-12 (19 days old, meeting ADR-13's 14-day rule; 8.23.1 is too new); no install scripts, no dependencies. Remove the override once wrangler and the plugin ship a fixed `ws` themselves. |
| BUG-009 | Test ADM-14 failed now and then: it checks the audit log never contains the test PIN "8642", but the log also holds 13-digit millisecond timestamps, which occasionally contain those digits by chance. A false alarm, not a leak. | S4 | fixed | test | 2026-12-01, engineer, full test run | Add-as-joined commit | The check removes 13-digit timestamps before searching. |
| BUG-008 | Dev admin reads (`/api/admin/groups`, `/groups/:id`) answered 500 `server_error` in a short burst on 2026-12-01, then about 1 call in 10, right after a test join and a stale-plan apply. Not reproduced afterwards (160 calls, 0 failures). Same calls pass locally. Cause unknown: possibly a transient D1 error. | S3 | open (monitoring) | dev | 2026-12-01, engineer, DEV-04 | Admin protocol commit | Diagnostics added: on non-prod, a caller who passed the admin key gets the error's message as `detail` (ADM-18). Live logs aren't reachable from the session (tail host blocked; the logs API needs "Workers Observability Write", not granted). If it recurs, read `detail` and fix. |
| BUG-011 | Browser test setup sometimes failed with "database is locked (SQLITE_BUSY)": the test helper and the local server wrote to the same local SQLite file at the same moment (seen once in UI-22's shared reset, 2026-12-02). Test-only; the app is unaffected. | Low | Fixed: the e2e helper retries a locked write up to 4 times (`test/e2e/seed.ts`); verified by the full browser run. |
| BUG-007 | `npm run verify` failed ENV-09 on a fresh checkout: the local server needs `.dev.vars` (for `PIN_PEPPER`), which is gitignored, so `/api/*` answered 500 "server_misconfigured". Earlier sessions had the file locally, which hid the problem. | S3 | fixed | test | 2026-11-21, engineer, first verify on a new session's branch | Admin protocol commit | `verify.mjs` creates `.dev.vars` from `.dev.vars.example` (local placeholders only) when it's missing. |
| BUG-006 | The duplicate-name question read "There's already a Alex…" (wrong "a"/"an" for names starting with a vowel sound). | S4 | fixed | prototype | 2026-11-21, walkthrough test PROTO-15 | Round 3 commit | Reworded so it works for any name: "There's already someone called {name} in {groupName}. Is that you?" |
| BUG-005 | A screen that had already closed could still act on a late server answer. Leaving a group screen while it was loading could move you to Home, and in the prototype, switching scenarios could land on the wrong screen. | S3 | fixed | local / prototype | 2026-11-21, prototype walkthrough test PROTO-05 | Round 2 commit | Screens ignore answers that arrive after they've closed (group screen and home check). |
| BUG-004 | The Join screen reused a saved copy of the group's details from the Home screen for the rest of the session. If the group changed, for example someone signed in, or a prototype scenario restarted, the screen could show stale names or miss that this browser was already a member. | S2 | fixed | local / prototype | 2026-11-21, prototype scenario walkthrough (SC-11) | Round 2 commit | The saved copy is now used once and then discarded. |
| BUG-003 | At 360 px wide, a long group name in the "Join {groupName}" button overflows by 12 px, causing sideways scrolling (NFR-1). Buttons don't wrap text by default. | S3 | fixed | local | 2026-11-21, test UI-12 | UI build commit | The Join button now wraps long names onto two lines. Found by UI-12 before anyone saw it. The first guess (PIN boxes) was checked with a measurement and ruled out. |
| BUG-002 | npm 10.9 crashes (`edgesOut`) resolving vitest's optional peers | S3 | verified | local | 2026-11-21, engineer | Setup commit | Workaround: `legacy-peer-deps=true`, with peers listed explicitly (ADR-13). Revisit on an npm upgrade. |

---

## Bug template

```
### BUG-nnn: <short title>
- Severity / Status / Env:
- Found: <date, by>
- Requirement: <FR or NFR id, if any>
- Steps to reproduce:
  1.
- Expected:
- Actual:
- Fix: <commit or PR link, date>
- Verified by: <test name or TPM, date>
```
