---
name: ui-review-signoff
description: Run a product owner's UI and workflow review and sign-off for an app being built with them, end to end. Map every screen and exact wording, get approval one question at a time, build with tests, then build an interactive review page (a clickable prototype of the real screens with scenario cards, tap-to-flag comments, pass/fail per scenario and live shared tracking) and an in-app Comment tool on the dev deployment with a fix → re-check → confirm loop, ending in a release gate. Use this whenever someone wants to review, test, approve or sign off screens, flows or a UX with a non-technical owner, set up UAT or a clickable prototype, collect design feedback on a running app, track review comments to closure, or run "the review process we used before", even if they don't say "sign-off" or "prototype".
---

# UI and workflow review and sign-off

A process for building an app *with* a product owner (the "TPM": the person who decides) so that every screen, word and flow is approved before it is built, reviewed in a clickable prototype, reviewed again in the real app, and released only when nothing is left open. Its core idea: **feedback is captured where the owner is looking, attached to the exact element and wording, and tracked live until the owner confirms the fix.** No feedback lives only in chat.

It was developed on a family gift-list web app (React + Cloudflare Workers); `assets/examples/` holds that project's working code for each piece. Adapt names and stack to the project at hand.

## The loop

```
1 Map        task map + interaction maps: every screen, state, and exact on-screen text with an ID
2 Approve    owner approves the maps; open questions asked one at a time, each with a recommendation
3 Build      server + screens + tests together; screens use the mapped text by ID
4 Prototype  real screens + pretend server in a shareable review page: scenario cards, flags, pass/fail
             loop: read flags → fix docs and code → republish → mark Done → owner re-checks
5 Dev        real app deployed with an in-app Comment button (dev only)
             loop: read comments → fix → deploy → resolve (audited) → owner confirms or re-opens
6 Release    gate checklist; nothing ships while any flag/comment is open or awaiting re-check
```

Each phase has a gate. Don't start the next phase until the owner has passed the gate, and say so plainly when they ask to skip one (offer what skipping would cost, then follow their decision and record it).

## How to work with the owner

These habits are what make the owner trust the process. Keep them throughout:

- **Plain language.** No jargon without a one-line explanation. Short tables beat paragraphs.
- **One question at a time**, each with options and a **recommendation**, using a question tool if one exists. Record every answer as a numbered decision (e.g. G45, S-2) in the doc it affects.
- **Docs first, then code, kept in sync.** A change to wording or a rule updates the map, then the code, then the tests. A wording-sync test makes drift impossible (see `references/mapping.md`).
- **Approval cards for anything that changes real data**: plan the change, show exactly what will happen, apply only after "yes".
- **Report honestly**: if something wasn't done or a test failed, say so; note deviations from the approved plan and why.

## Phase guides

Read the reference for the phase you're in; each has the details, templates and pitfalls.

| Phase | Read | Templates |
|---|---|---|
| 1–2 Map and approve | `references/mapping.md` | `assets/interaction-map-template.md` |
| 3 Build | `references/mapping.md` §Build | — |
| 4 Prototype review page (how to build it, how to run review rounds) | `references/prototype.md` | `assets/scenario-card-template.md`, `assets/review-round-template.md` |
| 5 Dev Comment tool (how to build it, how to run the comment loop) | `references/dev-comments.md` | `assets/review-round-template.md` |
| 6 Release gate and dev/prod tracking | `references/release.md` | `assets/releases-template.md` |
| Real-time tracking: what's recorded where (summary for docs/test plans) | `references/tracking.md` | — |

Working source from the original project, to copy and adapt: `assets/examples/README.md` lists each file and what it shows.

## Setting up a new project (first session)

1. Create the docs the loop writes into: a task map, interaction maps (one per section), a test plan that includes the review stages, a releases doc, a changelog. Use the templates.
2. Put all on-screen text in one module keyed by ID (e.g. `C-HOME-01`) and add the wording-sync test.
3. Agree the owner's working style (above) and record it where future sessions will read it (a handbook or CLAUDE.md).
4. Before the first prototype round, build the review page (`references/prototype.md`); before the first dev round, the Comment tool (`references/dev-comments.md`). Both take an hour or two and pay for themselves in the first round.

## At the start of every review round

1. Read every open flag/comment and every scenario result **from the shared store**, not from memory or chat.
2. Group them; for each, decide: fix, question for the owner, or won't-fix (with a reason the owner agrees to).
3. Fix docs + code + tests together; run the full check; republish/redeploy.
4. Mark each item Done with a one-line resolution saying what changed and where to look; the owner then re-checks in place.
5. Log the round (template) with each item, its change and its tests.
6. Tell the owner, in a short table, what changed and what's waiting for their re-check.
