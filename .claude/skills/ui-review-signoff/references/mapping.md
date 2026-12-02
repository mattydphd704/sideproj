# Phases 1–3: Map, approve, build

## Task map (whole app, once)
A table of every user task and system event with an ID (T-01…, S-01…): what it is, which requirement it serves, how often it happens, where it starts, and when it's done. Add an end-to-end workflow diagram (mermaid) for the main journeys and any risky one (e.g. a forgotten-password flow). The owner reviews this first; it is the index everything else points to.

## Interaction map (one per section)
Use `assets/interaction-map-template.md`. For each screen:
- **Status line**: DRAFT vN for approval → APPROVED (date, by whom) → built.
- **What it delivers / doesn't** (and why, with backlog IDs for the "doesn't").
- **Global rules** shared by every screen (GR-1…): layout, how errors appear, what is instant vs saved, dialogs.
- **Wireframe** in ASCII with each text labelled by its ID.
- **Wording table**: every visible string with an ID, the element, and the exact text. Placeholders like `{name}`.
- **API and errors**: each call, each result, and what the person sees.
- **Accessibility**: headings, labels, focus, keyboard, target size, narrow widths.
- **Scenarios** (SC-nn) that the prototype will run (see `prototype.md`).
- **Tests** planned, with IDs.
- **Decisions needed**: each with a recommendation; the owner answers one at a time; the answer replaces the recommendation in the same row, dated.

### Asking for decisions
Ask one question at a time with 2–4 options, the recommended one first and labelled. If the owner answers with something else (a new idea, a concern), stop, restate it, propose how it changes the map, and ask again. When the owner says "let's review this workflow", show the current flow as a step table before proposing changes.

## Wording sync
Keep every on-screen string in one module keyed by ID. A unit test parses the interaction maps' wording tables and fails if any ID's text differs between doc and code (or exists in only one). This turns "the owner asked for different words" into a one-line change in two places that can't be forgotten.

## Build (phase 3)
- Build server and screens together, then the tests with IDs from the test plan.
- For anything security- or privacy-critical, prove the test works by breaking the code deliberately and watching it fail, then restore.
- Run one command that does everything (install, audit, type check, build, migrations, unit/API tests, browser tests at phone and desktop sizes, prototype walkthroughs) and writes a results file that's committed with the code.
- When a build deviates from the approved map (a better idea, a constraint found), note it in the map and tell the owner.
