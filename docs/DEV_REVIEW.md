# Dev Review: the Real App as the Testbed

| | |
|---|---|
| **Status** | §1–§2 decided by TPM (2026-12-01). §3 (comment tool) **proposed, awaiting TPM approval** before it's built. |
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

## 3. Leaving comments in dev *(proposed: needs TPM approval to build)*

A small review tool, **only on dev** (and local), modelled on the prototype's flags so it works the same way.

**In the app:**
- A small round **"Comment"** button in a bottom corner of every screen, only on dev. On prod the button and its server route don't exist (fail closed: the server refuses unless `APP_ENV` is `dev` or `local`).
- Tap **Comment** → tap anything on the screen (a button, a label, an item) → a sheet opens with:
  - what you tapped (its text and, where there is one, its **C- wording ID**), and the screen;
  - **Type:** Change · Question · Bug;
  - **Scope:** just here · everywhere this screen appears · whole app (as in the prototype's global changes);
  - **Your comment** (up to 1,000 characters);
  - **Send**.
- Or **Comment on the whole screen** for layout and flow feedback.
- **My comments:** a list of what you've sent, each with its status (*Open*, *Done: what changed*, *Won't fix: why*, *Re-check*) and a **Confirmed** button for re-checks.

**What's recorded:** screen and address (with any group code replaced by `<code>`), element text, C- ID, type, scope, comment, screen size, app version, time, and who sent it (their display name in that group, if signed in). Nothing else.

**Server:** a `review_comments` table (migration 0004), `POST /api/review/comments` and `GET /api/review/comments/mine` for the app, and for the engineer an admin read endpoint plus a protocol operation `comment.resolve` (planned, reviewed and applied like every other admin change). Rate-limited.

**Tests:** comments save and list; refused on prod; code redacted from the address; only the sender sees theirs; resolve through the protocol; the button isn't in the prod build.

**Engineer's loop:** read open comments (`npm run admin -- comments`) → fix → deploy → resolve with notes → the TPM sees the status in **My comments** and confirms.

**Alternative, if you'd rather not build it:** keep leaving comments here in the chat. That's simpler, but comments aren't tied to the exact screen and element, and there's no shared open/done list.
