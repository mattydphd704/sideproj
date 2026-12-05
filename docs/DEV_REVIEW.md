# Dev Review: the Real App as the Testbed

| | |
|---|---|
| **Status** | §1–§2 decided by TPM (2026-12-01). §3 comment tool **approved and built** (2026-12-01), modelled on the prototype's flags. |
| **Last updated** | 2026-12-01 |
| **Decisions** | G38 (real data on dev), G39 (prod data checkpoint), G40 (comments on dev before prod) |

The TPM uses the **dev app as an end user, with real data** (G38) to test the design, the flow and the functionality together. Changes are asked for as **comments left in dev**. **Nothing is promoted to prod until every comment is resolved and the TPM approves.**

---

## 1. The testbed loop (G40)

```
 Build a section (maps → approval → code + tests → prototype review)
        │
        ▼
 Deploy to dev ─▶ TPM uses it as an end user, with real data
        │
        ▼
 TPM leaves comments in dev (design, flow, function, bugs)
        │
        ▼
 Engineer reads every comment ─▶ fixes docs + code together ─▶ tests ─▶ redeploys dev
        │                         marks each comment Done (or Won't fix, with a reason)
        ▼
 TPM re-checks and confirms ─▶ (repeat until no open comments)
        │
        ▼
 Release gate (TEST_PLAN §2.17), including REL-07 and REL-08 ─▶ prod, only with the TPM's go-ahead
```

**Rules:**
- **DR-1:** Comments are the change requests for dev. Each one gets a resolution: **Done** (with what changed) or **Won't fix** (with the reason, agreed with the TPM). Nothing is silently closed.
- **DR-2:** A comment that changes a requirement, rule or wording updates the docs first (brief, glossary, interaction maps, C- IDs), then the code, the same as prototype flags.
- **DR-3:** After a fix is deployed, the TPM **confirms** it. Until then it shows as *Re-check*.
- **DR-4:** **Nothing goes to prod** while any comment is open or awaiting re-check (REL-08).
- **DR-5:** Comments may quote real data (G38). They stay in the dev database only, like the rest of the real data, and are never copied into the repo; the engineer summarises them in docs without names or item details.

---

## 1a. The comment tool stays on dev (TPM, 2026-12-02)
- **Keep it working on dev** for every review round.
- **Never on prod:** the endpoints answer 404 and the button isn't shown unless `REVIEW_TOOL` is `on`, and never when `APP_ENV` is `prod` (REV-01). **Review comments are never copied to prod**, whichever option is chosen at REL-07.
- **Clearing comments:** once every comment is resolved and confirmed by the TPM (none open or waiting for re-check), the comments can be cleared from dev, only at the TPM's request, export first, through plan → review → apply.

## 2. Checkpoint: should the dev data go to prod? (G39, REL-07)

**Decision now:** build the checkpoint; **decide later**, once the app is approved for prod.

At the checkpoint the TPM chooses one:

| Option | What happens |
|---|---|
| **A. Start prod empty** | Prod starts fresh. Groups are created again on prod through the admin protocol. Dev keeps its data as the testbed. |
| **B. Promote the dev data** | A one-time, reviewed copy of the chosen groups, people and items from dev to prod. |

**If B, the promotion works like an admin change set:**
1. **Promotion plan:** the engineer lists exactly what would move (groups, people, items, visibility, stars, claims) and what wouldn't: test stand-ins, test items, review comments, the audit log, rate-limit counters, device sign-ins. The TPM reviews it.
2. **PINs must be set again.** Each environment has its own secret PIN key (`PIN_PEPPER`, ADR-05), and Cloudflare never reveals a secret once set, so dev PIN hashes can't work on prod. Promoted people arrive with their PIN **reset** and set a new one the first time they sign in on prod (the existing PIN-reset flow, G25). Hints are cleared with it.
3. **New codes and links.** Prod has a different address, so every invite link changes anyway. The recommendation is to give promoted groups **new codes** as well, since dev codes have been used on a test server.
4. **Sign-ins don't carry over:** everyone signs in once on prod.
5. **Safe copy:** export dev and prod first; the copy runs as one all-or-nothing import on prod; the counts are checked afterwards and reported to the TPM.
6. Dev keeps its data unless the TPM asks to clear it.

---

## 3. Leaving comments in dev *(built)*

A small review tool, **only on dev**, that works the same way as the prototype's flags: tap an element (its C- wording ID is captured) or the whole screen; Change, Question or Doesn't work; this screen only, or a global change for every place the screen appears or the whole app; resolved Done or Won't fix; Re-check; confirm.

**Rounds so far:** P1 (8 comments, 2026-12-01) and P2 (re-checks plus 9 comments, 2026-12-02), logged in UI_INTERACTION_MAPS §2.0a and §2.0b.

**What to review now (2026-12-01):** the Sections 2–4 preview screens inside your group (UI_INTERACTION_MAPS §2.0): My list, Add item, Everyone, item details, My claims, Invite, People. They run on sample data in your browser only.

**How to use it (TPM):**
1. Open the dev app and use it as normal. A round **Comment** button sits at the bottom right of every screen.
2. Tap **Comment** → **Tap something** → tap the part you mean. (While picking, taps don't press anything.) Or tap **Whole screen**.
3. Choose **Change**, **Question** or **Doesn't work**, choose what it **applies to**, write what should change, and tap **Send**.
4. When the engineer has dealt with it, the Comment button shows a number. Open it: each resolved comment says **Please re-check**, with what was done. Tap **Confirmed**, or **Still not right** and say why (it re-opens, keeping the history).
5. Open comments can be deleted (for example a duplicate). Resolved ones can't.
6. **Review changes** (round P3): when changes are ready, the panel says how many and offers **Review changes**. It goes through them one at a time: it **takes you to the screen** the comment was on (reopening its pop-up), **points at the element** you tapped (a pulsing outline), and shows **your comment** and **what was done**. Choose **Confirmed**, **Still not right** (say why; it re-opens), **Show me again** or **Skip**. If the exact text isn't on the screen any more, it says so: the change may have renamed or moved it. Each comment in My comments also has **Show me**. Comments made on the Join screen can't be reopened this way (the group code is never stored); open your invite link instead.

**Code:** `src/web/review/` (the button, picking, form, My comments), `src/worker/routes/review.ts` (endpoints), migration `0004_review_comments.sql`, admin protocol 1.1 `comment.resolve`. **Switched on** by the dev config only (`REVIEW_TOOL = "on"` in `wrangler.dev.jsonc`); everywhere else, and always on prod, the endpoints answer 404 like any unknown path and the button never appears.

### Design (as approved)

**In the app:**
- A small round **"Comment"** button in a bottom corner of every screen, only on dev. On prod the server refuses (404) and the button isn't shown (fail closed: off unless `REVIEW_TOOL` is `on`, and never when `APP_ENV` is `prod`).
- Tap **Comment** → tap anything on the screen (a button, a label, an item) → a sheet opens with:
  - what you tapped (its text and, where there is one, its **C- wording ID**), and the screen;
  - **Type:** Change · Question · Bug;
  - **Scope:** just here · everywhere this screen appears · whole app (as in the prototype's global changes);
  - **Your comment** (up to 1,000 characters);
  - **Send**.
- Or **Comment on the whole screen** for layout and flow feedback.
- **Theme switch (round P5, C5):** a round button just left of **Comment** cycles Device → Light → Dark for testing both modes; the choice is remembered in this browser. Dev only, like the rest of the tool.
- **Where the panel sits (round P5, C6):** on screens 1200 px and wider, the comment panel and Review changes sit down the right edge beside the app, so the screen stays visible; on phones they're a bottom sheet.
- **My comments:** a list of what you've sent, each with its status (*Open*, *Done: what changed*, *Won't fix: why*, *Re-check*) and a **Confirmed** button for re-checks.

**What's recorded:** screen and address (with any group code replaced by `<code>`), element text, C- ID, type, scope, comment, screen size, app version, time, and who sent it (their display name in that group, if signed in). Nothing else.

**Server:** a `review_comments` table (migration 0004), `GET /api/review/config`, `POST`/`GET /api/review/comments`, and `POST …/:id/confirm`, `POST …/:id/reopen`, `DELETE …/:id` for the app, and for the engineer an admin read endpoint plus a protocol operation `comment.resolve` (planned, reviewed and applied like every other admin change). Rate-limited.

**Tests:** REV-01 to REV-10 (TEST_PLAN §2.10a): off unless switched on and never on prod; saved with what was tapped and the code removed from the address; only the sender (or the same member on another browser) sees theirs; resolve through the protocol, Re-check, confirm; re-open keeps history and makes an earlier plan stale; delete only open ones; rate limit; in the browser, picking doesn't press the tapped button, whole-screen comments, re-check, no button where it's off.

**Engineer's loop:** read open comments (`npm run admin -- comments`) → fix → deploy → resolve with notes → the TPM sees the status in **My comments** and confirms.

**Addresses:** a comment keeps the screen's address with any group code replaced by `<code>`, plus only which pop-up and item it was on (`sheet`, `item`), so Review changes can reopen it.

**"Mine":** a comment belongs to the browser it was sent from (a reviewer cookie, stored hashed) and to the group member signed in when it was sent, so the TPM sees theirs on phone and laptop once signed in to the same group.
