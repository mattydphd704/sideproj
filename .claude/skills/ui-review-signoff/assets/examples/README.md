# Example code (from the Gift Lists project)

Working code for each piece, to copy and adapt. Stack: React 19 + Vite + Tailwind/shadcn, Cloudflare Workers (Hono) + D1. Project-specific names (Smith Family, C- wording IDs, routes) are just examples.

| File | Shows |
|---|---|
| `identify.ts` | Works out what was tapped and its wording ID, by matching on-screen text to the wording module. Shared by the prototype and the dev Comment tool. |
| `prototype/prototype.html`, `prototype/main.tsx` | Separate entry: install the pretend server, start in-memory routing, render the review page. |
| `prototype/Prototype.tsx` | The review page: scenario list with status, phone frame, flag mode (capture-phase listeners), flag form with scope, result buttons, re-check logic, global changes, organiser and "others" actor panels. |
| `prototype/flags.ts` | The shared store for `flags` and `runs` (platform shared database with live snapshots; localStorage fallback). |
| `prototype/mockServer.ts` | The pretend server: replaces `fetch` for `/api/*`, reuses the real validation modules, same errors; `actAs()` for actor buttons. |
| `prototype/scenarios.ts` | Scenario cards (who, arrives, browser, start, test data, steps, outcome, screens, setup, actor buttons) and the shared test data. |
| `prototype/prototype.css` | Page layout (list · phone · side panel), phone frame, hover/picked outlines, pills. |
| `prototype/build-prototype.mjs`, `prototype/vite.prototype.config.ts` | Builds the page into one self-contained HTML file (fonts inlined) for publishing. |
| `prototype/prototype.spec.ts` | Walkthrough tests: each scenario card performed exactly as written (Playwright). |
| `dev-comments/ReviewTool.tsx` | The in-app Comment button: pick an element or screen, form with scope, My comments with confirm / re-open, Review changes walkthrough with the pulsing outline. |
| `dev-comments/review.ts` | Server endpoints, fail-closed switch (`REVIEW_TOOL` on and not prod), rate limits. |
| `dev-comments/0004_review_comments.sql` | The comments table and its constraints. |

The audited resolve step (`comment.resolve` in a plan → approve → apply change set) lives in that project's admin protocol; `references/dev-comments.md` describes it so you can build the equivalent.
