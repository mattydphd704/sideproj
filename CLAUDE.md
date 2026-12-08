# Working agreements

## One decision at a time
**Top priority.** Don't send the user a wall of information or several decisions at once for review, sign-off or approval.
- Present **one decision per message**, then wait for the answer before raising the next.
- Combine only when decisions are truly linked: they must be decided together, or one is a sub-decision that refines another.
- Keep each message short: the decision, the minimum context, options with pros and cons, and a recommendation.
- Track the rest of the queue in the docs (e.g. the glossary's Open items), not in chat.

## When the user says "unclear"
**Top priority.** When the user answers a question with "unclear" (or "not sure", "don't know what this means"), don't just restate it or mark it open. Explain it with:
- **Context:** what the decision is and why it matters for the app.
- **A user need or use scenario:** a concrete person doing a concrete thing in the app.
- **Examples:** real recipes, real labels and screens, and how each option plays out.
- **Options with pros and cons**, plus a recommendation.

## Docs
- `docs/glossary.md` is the source of truth for terms, UI labels and code names. Update it first when a term changes, add a change-log row, and link to it rather than redefining terms.
- MVP scope: `docs/feature-planning/mvp.md`. Future ideas: `docs/feature-planning/otherideas.md`.

## Platform
React Native + Expo, mobile first. The first build ships as mobile web for a beta with invited users; app-store builds come later.
