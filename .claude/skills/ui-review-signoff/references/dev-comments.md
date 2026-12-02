# Phase 5: The in-app Comment tool on dev

Once a section runs on a real (dev) deployment, the owner uses it as an end user, with real data, and leaves feedback **in the app itself**. The tool works like the prototype's flags, so the owner already knows it.

## What the owner sees
- A small round **Comment** button in a bottom corner of every screen (dev only).
- Tap it → **pick an element** (crosshair, hover outline) or **this whole screen**.
- Form: kind (Change / Question / Doesn't work), note, and scope: *here*, *everywhere this screen appears*, or *the whole app*.
- **My comments**: each with its state — Open, **Please re-check** (with the engineer's resolution), Confirmed — and buttons **Looks good** (confirm) or **Still not right** (re-open with a note).
- **Review changes**: a walkthrough of every comment waiting for re-check that takes the owner to the screen and **pulses an outline on the element** the comment was about, then asks Looks good / Still not right.

## Build it
Example code: `assets/examples/dev-comments/`.

**Server** (fail closed: off unless explicitly switched on, never in production):
- `enabled = env.REVIEW_TOOL === "on" && env.APP_ENV !== "prod"`; when off, every endpoint answers 404 exactly like an unknown path, and the button isn't rendered.
- Table (`0004_review_comments.sql`): id, kind, scope, screen_key, screen_label, path (with secrets like codes redacted), element, copy_id, note, status (`open`/`done`/`wontfix`), resolution, resolved_at, confirmed_at, reopened_count, author (hash of a reviewer cookie, optional member id and name), viewport, app_version, timestamps. Constraints: a resolved comment must have a resolution; confirmed only after resolved.
- Endpoints: `GET config`, `POST comments`, `GET comments` (the author's own; an admin view lists all), `POST comments/:id/confirm`, `POST comments/:id/reopen {note}` (appends the note, back to open), `DELETE comments/:id` (author, while open).
- Rate-limit creation; cap note length; record the app version so you know which build was reviewed.

**Client:**
- Mount `<ReviewTool/>` once at the app root; it asks `config` and renders nothing when disabled.
- Picking uses the same `identify()` as the prototype (wording ID from on-screen text). Screen name: an open dialog's title, else the page title.
- Re-check walkthrough: find the element again by its recorded text (`findCommentTarget`), scroll to it, add a pulsing outline class for ~4 s (respect reduced motion).

**Engineer side:**
- A CLI or script lists comments by state: `comments open | recheck | all`.
- **Resolve through an audited change**, not a raw database edit: a change set `{ op: "comment.resolve", commentId, status: "done" | "wontfix", resolution }` is **planned** (shows exactly what will change), shown to the owner as an **approval card**, then **applied** once. The plan stores the comment's state; if it was re-opened in between, apply is refused as stale. Every change set is kept in an audit log.

## Rules (adapt the IDs)
- Every comment ends **Done** (with what changed) or **Won't fix** (with a reason the owner agreed). Nothing is closed silently.
- A comment that changes a requirement or wording updates the docs first, then code and tests.
- A fix isn't finished until the owner **confirms** it in place.
- **Nothing is released while any comment is open or awaiting re-check.**
- Comments can quote real data; they stay in the dev database and are **never copied to production**; docs summarise them without personal details.
- Once every comment is confirmed, the owner may ask to clear them (export first, then an audited change).

## Freshness note
Comments appear in the owner's list on load and on a slow poll; the engineer reads them at the start of every round. Before the first dev round, ask the owner to try the tool once (one test comment) so the round starts smoothly.
