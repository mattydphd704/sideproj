# Other Ideas — Future Consideration

_Last updated: 2026-12-08. Ideas from the feature-planning doc that are **not** in the MVP ([`mvp.md`](./mvp.md)). IDs match the planning doc. Your notes and decisions so far are kept with each item. Terms are defined in the [glossary](../glossary.md)._

## V2 candidates

### Rating

| ID | Idea | Notes and decisions so far |
| --- | --- | --- |
| R2+ | **Bonus question bank**: one extra category question per log ("better leftovers?", "worth the effort?", "serve to guests?", "more comforting?", "picky eaters?", "meal prep?", "fewer dishes?", "no stove?", "summer/winter?") | Parked: "very complicated, come back to". If revived, start with 3–4 questions. |
| R5+ | **Full title catalogue**: House Classic, Weeknight Hero, Worth the Effort, Leftover Legend, Dinner Party Pick, Comfort Champ, Crowd Pleaser, Prep Pro, One-Pot Wonder, No-Stove Wonder, Hidden Gem, Rising | Parked: "worry about later". Most titles depend on the bonus questions. |
| R6 | **Category boards**: ranked lists by theme (your best leftovers, best no-stove meals), for you, your friends, or everyone | Parked: "unsure, worry about later". Built from the bonus questions. |
| R7 | **Comeback rate**: the share of cooks who made a recipe again; the community headline metric ("92% make it again") | Decided: **all-time** window; shown after **5 Cooks**. Easy recipes may score higher, so show an **effort score aggregated from how users rate the recipe** next to it. Personal version ("you've made it again 4×"): **yes**. |
| R8 | **Score layers**: personal, friends (weighted by taste match), everyone | Parked: "worry about later". Signal weight idea: Cook with photo > Cook without photo > save > like. |

### Remixes

| ID | Idea | Notes and decisions so far |
| --- | --- | --- |
| X1+ | **Family tree display**: a tree view, a ranked list of versions, or a change summary ("14 remixes · most add brown butter") | The MVP tracks versions; the visual tree comes later. |
| X2+ | **Promotion rule for the top version**: head-to-head among people who made both · higher comeback rate · assembled from the best changes · creator approves | Not decided. |
| X5 | **Change lift**: each change tied to how its Cook ranked ("Cooks with brown butter rank higher") | Parked: "later". Open question: does each change feed the overall lift? Remixes count as Cooks, and the more something is made, the more it affects popularity. Decide whether **frequency outweighs head-to-head ranking**. |

### Import

| ID | Idea | Notes and decisions so far |
| --- | --- | --- |
| I2+ | TikTok and YouTube import | After the Instagram beta |
| I4+ | Voice dictation, browser extension, email forward, bulk import (other apps, Pinterest boards, bookmarks) | |
| I6 | **Merge duplicate imports** into one canonical recipe | "Not sure how this would work. Lots of recipes are similar but differ slightly. Auto merge or user-driven merge?" Options: same link · title + ingredient overlap · AI similarity; join silently · ask "is this the same as…?" · keep a personal copy linked to the canonical one. |
| — | Import review screen options: auto-save · full review · flag only low-confidence fields | |

### Display

| ID | Idea | Notes and decisions so far |
| --- | --- | --- |
| D2 | **Timeline view**: parallel steps, active vs. waiting time, "eat at 7, start at 6:05", multi-recipe meals, adjusted to your pace | "That's cool" |
| D3 | **Prep-first view**: chopping and measuring grouped by when each item is needed | "That'd be helpful, especially when something like oil is used twice (once at the beginning, once at the end); it should show that." (The split-amount data is already in the MVP recipe format, I5.) |
| D4 | **Notes pinned to steps**: friend notes, your past notes, popular notes | |
| D5+ | Voice control in cook mode ("next", "how much butter?"); propped-up landscape layout | |
| D7+ | "Why you might like it" line on the summary card (needs Taste DNA) | |

### Social

| ID | Idea | Notes and decisions so far |
| --- | --- | --- |
| S2 | **Friend signals and recs**: "3 friends made this", direct recs to a friend, friends' top lists, a friend's best version | Keep |
| S3 | **Taste DNA**: learned profile of cuisines, ingredients, techniques, flavors, effort; what your dislikes have in common | Keep. "Refines what they like, not just typical cuisine based." |
| S5+ | Dinner Duel formats: household duel (everyone votes), friend duel (send two options to a friend) | |
| S7 | **Notifications**: friend cooked your recipe, your remix was promoted, unfinished log, rotation nudges, dinner-time Duel | Keep. Needs a frequency cap. |
| S1+ | Extra feed post types: milestones, list updates, new titles, challenge entries; Friends / Discover tabs | |

### Organizing

| ID | Idea | Notes and decisions so far |
| --- | --- | --- |
| O1+ | Follow a friend's list; ranked lists; smart lists that update from rules ("Thai, under 30 min, Chef's kiss") | |
| O4+ | More social sorts: hidden gems, biggest disagreements with friends, most remixed | Partly in the MVP nudges |
| — | Collection views: photo grid, Cook history calendar, cookbook-style shelves, stats | |

## V3 / backlog

| ID | Idea | Notes |
| --- | --- | --- |
| R2c | **Category by meal type + effort** ("Weeknight main" vs. "Weekend project") for fairer head-to-heads | Backlog. Fixes the tacos-vs-short-ribs mood problem. Needs crowd-sourced effort data (D7), so new recipes start with none. |
| T1 | **Templates** built from slots (grain bowl, tacos, stir-fry, pasta, sheet-pan, frittata, salad, soup, smoothie) | Backlog. Open: own object or remixable recipe? Generic or adaptive steps? Starter set or user-built? Could be detected from Cooks ("you've made 6 grain bowls"). |
| T2 | Template options filtered by diet, allergies, dislikes, goals, pantry, household | Backlog. Diet and allergy inputs may be collected at onboarding anyway. |
| T3 | Combo tracking and ranking ("9 of 40 combos made") | Backlog |
| T4 | Next-combo suggestions (best bet, stretch, use it up, friend's pick, seasonal) | Backlog |
| T5 | Shared templates that re-filter to the viewer's constraints | Backlog |
| S6 | Year-in-review "Wrapped" | |
| S10 | Shared kitchens for couples and households | |
| O6 | Search by ingredient or pantry; "use it up" | |

## Revisit later / unclear

| ID | Idea | Notes |
| --- | --- | --- |
| S8 | Weekly challenges, cuisine passport, friend-group and remix challenges | Revisit later |
| O2 | Effort-vs-reward sort | "No idea what this means." It ranks recipes by how good they are relative to the active time they take, i.e. the best weeknight value. Revisit later. |
| O3 | Context sorts: occasion, season, cost, dishes to wash, fewest ingredients | Revisit later |
| R1 alt | "Who would you make this for?" bucket question (just me / family / guests) | Not chosen. Could become occasion tagging. |
