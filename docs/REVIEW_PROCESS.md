# UI and Workflow Review and Sign-off

| | |
|---|---|
| **Purpose** | How every screen and workflow goes from idea to prod with the TPM's sign-off, and how review feedback is **tracked in real time** at each stage. Part of the overall test approach (TEST_PLAN §1). |
| **Status** | In use since 2026-11-21; written up 2026-12-02 at the TPM's request. Also packaged as a reusable skill: `.claude/skills/ui-review-signoff/` (for other projects). |
| **Related** | UI_TASK_MAP.md, UI_INTERACTION_MAPS.md, DEV_REVIEW.md, ADMIN_PROTOCOL.md, TEST_PLAN.md, RELEASES.md |

---

## 1. The loop

```
 1 Map        task map + interaction map: every screen, state and exact wording (C- IDs)
      │       open questions get IDs and a recommendation
      ▼
 2 Approve    TPM approves the map, one question at a time ─────────────── gate: no code before this
      ▼
 3 Build      server + screens together, tests written with the code; wording checked against the map
      ▼
 4 Prototype  the real screens with a pretend server, driven by scenario cards (SC-nn)
      │       TPM walks each card: Works as expected / Needs changes / Flag an element
      │       ◀── engineer fixes docs + code, marks flags Done; scenario shows "Re-check"
      ▼                                                    gate: no open flags, scenarios passing
 5 Dev        the real app on real infrastructure, used with real data
      │       TPM leaves comments with the in-app Comment button
      │       ◀── engineer fixes, deploys, resolves via approval card → "Please re-check" → TPM confirms
      ▼                                                    gate: no comment open or awaiting re-check
 6 Release    release gate checklist (REL-nn), prod push record (RELEASES.md) ── TPM go-ahead
```

Every arrow back (◀──) is the same three moves: **change the docs, change the code and tests, show the TPM again.** Nothing is closed silently.

## 2. Real-time tracking: what is recorded, where

Feedback is captured **where the TPM is looking**, attached to the exact element and wording, and both sides can see its state at any moment. This replaces lists in chat and screenshots in email.

| Stage | Tool | Each record holds | States | Who reads it, how |
|---|---|---|---|---|
| **Prototype** | Flag button and scenario result buttons in the prototype page (shared store: `flags` and `runs` collections) | scenario, screen, element, wording ID, note, kind (change / question / bug), scope (this scenario or global for a screen or the whole app) | Flag: open → done (with resolution). Scenario: Works as expected / Needs changes; a later global fix turns a pass into **Re-check** | Engineer reads both collections at the start of every round; the TPM sees progress ("N of M working") in the page |
| **Dev** | **Comment** button in the real app (dev only; `review_comments` table, migration 0004) | screen, path, element, wording ID, note, kind, scope (here / everywhere this screen appears / whole app), app version, viewport | open → done / won't fix (with resolution) → **Please re-check** → confirmed, or re-opened with a note | `npm run admin -- comments [open\|recheck\|all]`; resolutions go through the admin protocol (plan → TPM approval card → apply) so every close is audited; the TPM uses **Review changes** to walk each resolved comment in place |
| **Release** | RELEASES.md ledger and gate table; TEST_RESULTS.md | each feature's state on dev and prod; each gate item ✅ / ⏳ with evidence | per push | TPM and engineer, before any prod push |

**Why it works:**
- The TPM never has to describe *where* something is: the tool records the screen, element and wording ID.
- **Global scope:** one comment about a rule ("all error text bold") reaches every scenario or screen it applies to, and only those.
- **Re-check is mandatory:** a fix is not done until the TPM confirms it in place. Release gates count open *and* waiting-for-re-check items.
- **Nothing is lost between sessions:** flags, runs and comments live in shared stores, not in the chat.
- **Audit:** dev resolutions are admin change sets, logged with who approved them and when.

## 3. Gates

| Gate | Passes when | Recorded in |
|---|---|---|
| Map approved | TPM approved the interaction map and every open question for it | UI_INTERACTION_MAPS (status line, decision IDs) |
| Build done | `npm run verify` passes (unit, API, browser, prototype walkthroughs, wording sync) | TEST_RESULTS.md |
| Prototype signed off | every scenario "Works as expected"; no open flags | prototype `runs` and `flags` |
| Dev signed off | no comment open or awaiting re-check; TPM's UAT sign-off | `npm run admin -- comments`; RELEASES.md REL-02, REL-08 |
| Release | every REL item ✅ or waived by the TPM for that push | RELEASES.md |

## 4. Test approach links
- Each scenario card has an automated walkthrough (PROTO-nn) that follows the card's steps exactly, so the card and the screens can't drift apart (TEST_PLAN §2.12b).
- Each review round's fixes get tests (GRP/UI-nn); the comment tool itself is tested (REV-nn).
- Wording on screen is checked against the map's C- IDs (UI-13), so a wording change in review updates both.
- Review rounds are logged in the interaction maps (R1–R3, P1–P4, §7) with each comment, its change and its tests.

## 5. Working style (TPM)
Plain language; one question at a time with a recommendation; short tables; approval cards for anything that changes data; docs updated with every change; never anything pushed to prod without the go-ahead.
