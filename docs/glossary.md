# Glossary

_Last updated: 2026-12-08. The single source of truth for what we call things: in conversation, in the UI, and in code. Feature IDs (C2, R1, X6, …) point to [`feature-planning/mvp.md`](./feature-planning/mvp.md) and [`feature-planning/otherideas.md`](./feature-planning/otherideas.md)._

## How to use this file

- **Term** is what we say in planning. **UI label** is what users see. **Code name** is what the code uses.
- **Status**: **Agreed** = decided · **Proposed** = a draft for us to confirm or change · **Open** = needs a decision.
- When a term changes, update it here first, then the docs and code that reference it.
- Every new feature doc should use these terms and link here instead of redefining them.

### Naming conventions (Proposed)

| Thing | Convention | Example |
| --- | --- | --- |
| Entities (types / models) | PascalCase, singular | `Cook`, `RecipeVersion` |
| Fields | camelCase | `makeCount`, `cookedAt` |
| Enum values | snake_case strings | `chefs_kiss`, `back_burner` |
| Database tables | snake_case, plural | `cooks`, `recipe_versions` |
| IDs | `id` field, string UUID; foreign keys as `<entity>Id` | `recipeId`, `userId` |
| Timestamps | `<verb>At`, ISO 8601 in UTC | `createdAt`, `cookedAt` |

---

## 1. Core concepts

| Term | Definition | UI label | Code name | Status | Ref |
| --- | --- | --- | --- | --- | --- |
| **Recipe** | A dish with ingredients and steps. It is the unit that gets ranked; its versions and Cooks roll up into it. | Recipe | `Recipe` | Agreed | X1, X2 |
| **Cook** | One time a user made a recipe. The unit of activity: it holds the bucket, photo, changes and notes. | Cook / "I made this" | `Cook` | Agreed | C2 |
| **Make count** | Number of Cooks a user has logged for a recipe (all versions). | "Made 12×" | `makeCount` | Agreed | R4 |
| **Core loop** | Cook → log → rank → share → friends react or save → a friend cooks it. | — | — | Agreed | C1 |
| **Creator** | The user (or source) a recipe originally came from. Always credited. | "Based on …" | `creatorId`, `source` | Proposed | X2, S12 |
| **Follow** | One-way connection, the Beli model: you follow someone and see their Cooks; they don't have to follow back. Profiles show Followers and Following counts. | Follow · Followers · Following | `Follow` (`followerId`, `followeeId`) | Agreed | S1 |
| **Friend** | Planning shorthand for someone you follow. Not a separate object; "friends" in feature docs means the people you follow. | — | — | Agreed | S1, S2, S4 |
| **Private account** | An account whose follows need approval (follow request). _Check against Beli's current behavior before specs._ | Request to follow | `Follow.status`: `pending`, `accepted` | Proposed | S1, S11 |

## 2. Rating and ranking

| Term | Definition | UI label | Code name | Status | Ref |
| --- | --- | --- | --- | --- | --- |
| **Bucket** | The one-tap verdict after a first Cook. | — | `Bucket` (enum) | Agreed | R1 |
| ↳ Chef's kiss | Loved it. | Chef's kiss | `chefs_kiss` | Agreed | R1 |
| ↳ Try again | Good, not great; worth cooking again with changes. Optional change chips; adds the recipe to the Try again list. The entry point to Remix. _Working name; beta testers will suggest the final one._ | Try again (with tweaks) | `try_again` | Proposed | R1, O1 |
| ↳ One-and-done | Didn't like it; won't make it again. | One-and-done | `one_and_done` | Agreed | R1 |
| **Remake rating** | The question on a repeat Cook: "Compared to last time?" Moves the recipe within or between buckets (see R1 table). | Better · Same · Worse | `RemakeRating`: `better`, `same`, `worse` | Agreed | R1 |
| **Version head-to-head** | On a remake that differs from a version you've made: "Which did you like better: the original or this version?" The winner becomes your default version. | — | `Comparison` with `kind: version` | Agreed | R1, X6 |
| **Rotation status** | Set in the list-management view, not after a Cook. Controls what's recommended to you. | — | `RotationStatus` (enum) | Agreed | O1, O4 |
| ↳ Keep in rotation | Still a regular. | Keep in rotation | `in_rotation` | Agreed | O1 |
| ↳ Back-burner | Paused; resurfaces if others make and like it. | Back-burner | `back_burner` | Agreed | O1 |
| ↳ 86 it | Retired. Also offered after a Worse remake of a Try again recipe. | 86 it | `eighty_sixed` | Agreed | O1, R1 |
| **Head-to-head** | A two-recipe comparison used to place a recipe in your list. | — | `Comparison` | Agreed | R2 |
| **Comparison question** | The question asked in a head-to-head. _Open: to be decided by testing 2–3 candidate wordings with beta users._ | e.g. "Which would you rather make tonight?" | `comparisonPrompt` | Open (beta test) | R2 |
| **Too close to call** | Answer that records a tie. | Too close to call | `outcome: tie` | Proposed | R2, R3 |
| **Can't compare** | Answer that skips an unfair pair and offers a more similar recipe. | Can't compare | `outcome: skipped` | Proposed | R2 |
| **Like with like** | Head-to-heads only pair recipes in the same **category**. | — | — | Agreed | R2 |
| **Category** | The grouping used for fair comparisons and per-category taste match. Beta: **meal type** only. Meal type + effort is backlogged. | Breakfast · Main · Side · Soup & salad · Dessert · Baking · Snack · Drink | `category`: `breakfast`, `main`, `side`, `soup_salad`, `dessert`, `baking`, `snack`, `drink` | Agreed (values Proposed) | R2, S4 |
| **Placement** | Finding a recipe's spot in your list; at most 2–3 head-to-heads, then estimated. | — | — | Proposed | R3 |
| **Rank later** | Skipping placement; the Cook waits in a queue. | Rank later | `placementStatus: pending` | Proposed | R3 |
| **Rank** | A recipe's position in your list. | "#3" | `rank` | Agreed | R5 |
| **Percentile** | Rank as a share of your list. | "Top 10%" | `percentile` | Agreed | R5 |
| **Personal score** | What you like: from buckets, head-to-heads, make count and remixes. Head-to-heads lead; make count adds a capped bonus with diminishing returns. Orders your list. | — (not shown as a number) | `personalScore` | Proposed | R4 |
| **Discovery score** | For finding new recipes: your tastes plus other users' rankings. | — (not shown) | `discoveryScore` | Proposed | R4 |
| **Title** | A fun label earned by a recipe, shown with its percentile. | e.g. "House Classic · Top 5%" | `Title` | Proposed | R5 |
| **Comeback rate** | Share of people who cooked a recipe and made it again (all-time, shown after 5 Cooks). V2. | "92% make it again" | `comebackRate` | Agreed (V2) | R7 |

## 3. Recipes, versions and remixes

| Term | Definition | UI label | Code name | Status | Ref |
| --- | --- | --- | --- | --- | --- |
| **Original** | The recipe as first imported or uploaded. | Original | `RecipeVersion` where `kind: original` | Agreed | X2 |
| **Version** | Any saved form of a recipe: the original, a remix, or someone's default. | — | `RecipeVersion` | Proposed | X1 |
| **Change** | One modification made during a Cook. | — | `Change` | Agreed | X4 |
| **Keep / Drop** | Per change, at the end of a Cook. Kept changes go into your default version; dropped ones are recorded as tried, not recommended. | Keep ✓ · Drop ✗ | `Change.kept` (boolean) | Agreed | X4 |
| **Brand** | Optional brand on an ingredient or a swap. | Brand | `brand` | Agreed | X4 |
| **Change type** | What kind of change it was. | Swap · Skip · More · Less · Add · Method · Time/temp | `ChangeType`: `swap`, `skip`, `more`, `less`, `add`, `method`, `time_temp` | Proposed | X4 |
| **Variation** | A Cook with small changes; still the same recipe. | — | — | Proposed | X1 |
| **Remix** | A version whose changes are big enough to be its own named recipe. _Open: the threshold will be set from real usage data. For the beta, every Cook with changes is logged as a variation and no threshold is enforced._ | Remix | `RecipeVersion` where `kind: remix` | Open (data-driven) | X1 |
| **Change reason** | Optional, asked once per Cook ("What were these changes for?"); can be set per change. | Reason chips | `Change.reason` | Agreed | X4 |
| ↳ To improve it | Counts toward optimizing the recipe. | Better flavor · Better texture · Fixed a problem | `better_flavor`, `better_texture`, `fixed_problem` (group `improve`) | Proposed | X4, X2, X5 |
| ↳ Out of necessity | Measures whether the rating held up; builds safe swaps. | What I had · Faster / easier · Budget | `what_i_had`, `faster_easier`, `budget` (group `necessity`) | Proposed | X4 |
| ↳ For a diet | Builds labeled versions, compared only within that version. | Vegan · Vegetarian · Gluten-free · Dairy-free · Lighter | `vegan`, `vegetarian`, `gluten_free`, `dairy_free`, `lighter` (group `diet`) | Proposed | X4, X1 |
| **Remix label** | Optional name on a remix, e.g. "Vegan". From a diet reason chip or given by its maker. Most remixes have none. | "Vegan" | `RecipeVersion.label` (nullable) | Agreed | X2, X4 |
| **Most popular remixes** | A ranked list of a recipe's most popular remixes (top 3–4). Unlabeled remixes show their key changes; only versions made for a reason (diet chip or a name its maker gives) get a label. Replaces the single "Top version". Beta rule: most Cooks, then best ratings. | Most popular | `RecipeVersion` where `kind: remix`, ordered by `popularityRank` | Agreed (rule Proposed) | X2 |
| **Default version** | A user's saved preferred version of a recipe. | Mine / "My default version" | `defaultVersionId` (per user + recipe) | Agreed | X6 |
| **Version switch** | The toggle on a recipe. Opens on **Mine** if you have a default version, otherwise on Most popular. | Original · Mine · Most popular | — | Agreed | X2, X3, X6 |
| **New tweaks badge** | On your version: shows popular changes from other cooks you haven't tried; taps through to Most popular. | "3 new popular tweaks" | — | Proposed | X6, X3 |
| **Swap chip** | Inline marker on an ingredient showing that alternatives exist. | "sour cream [3 swaps]" | — | Agreed | X3 |
| **Change stat** | Share of cooks who made a given change. | "¾ cup sugar: 64% of cooks" | `changeShare` | Agreed | X3 |
| **Change lift** | How much a change raises or lowers rankings. V2. | — | `changeLift` | Proposed (V2) | X5 |

## 4. Recipe structure

| Term | Definition | UI label | Code name | Status | Ref |
| --- | --- | --- | --- | --- | --- |
| **Ingredient** | One item in a recipe: amount, unit, item, prep, group, optional flag. | — | `Ingredient` | Proposed | I5 |
| **Ingredient group** | A sub-list within a recipe. | "For the sauce" | `group` | Proposed | I5 |
| **Step** | One instruction, with the ingredients it uses, timers, temperature and active vs. waiting time. | Step 3 | `Step` | Proposed | I5 |
| **Ingredient use** | An ingredient's amount used in a specific step; one ingredient can be split across steps (oil at the start and the end). | — | `StepIngredient` | Proposed | I5, D3 |
| **Active time / total time** | Hands-on time vs. start-to-finish time. | "25 min active · 1 hr total" | `activeMinutes`, `totalMinutes` | Proposed | I5, D7 |
| **Personal layer** | A user's own data on a recipe (changes, cook times, notes), stored on top of the shared recipe. | — | per-user tables keyed by `userId` + `recipeId` | Proposed | I5 |
| **Notes to self** | Private notes shown before your next Cook. | Notes | `Cook.note` | Proposed | C2, X6 |
| **Source** | Where a recipe came from (URL, Instagram, photo, text, user upload). Stored as metadata on every imported recipe; shown as a credit with a clickable link on the recipe and in lists; opens outside the app. We keep only the recipe, never blog text or photos. | "From …" ↗ | `source` (URL or name), `sourceType` | Agreed | I1–I4, O1 |
| **Step matching** | Linking each ingredient to the step(s) that use it, to build step cards. By rules for structured sites; by AI otherwise. Unmatched ingredients show as "You'll also need". | You'll also need | — | Agreed | I1, I5, D1 |
| **Import** | Turning outside content into a structured recipe, then a review step. | Import | `Import` | Proposed | I1–I5 |
| **Meal type / cuisine** | Auto-tags added on import. | Tags | `mealType`, `cuisine` | Proposed | I5 |

## 5. Display and cooking

| Term | Definition | UI label | Code name | Status | Ref |
| --- | --- | --- | --- | --- | --- |
| **Step card** | A step shown with its own ingredients and amounts. The default recipe view. | Steps | — | Agreed | D1 |
| **Classic view** | Full ingredient list, then numbered steps; one toggle away from step cards. | Classic | — | Agreed | D1 |
| **Cook mode** | Full-screen, one-step-at-a-time cooking view with timers and the screen kept on. | Cook mode / "Start cooking" | `CookMode` | Agreed | D5 |
| **Summary card** | Quick facts at the top of a recipe. | — | — | Proposed | D7 |
| **Effort** | Crowd-sourced difficulty, aggregated from users' taps when logging. | Easy · Medium · Project | `effort`: `easy`, `medium`, `project` | Proposed | D7, R7 |
| **Dishes** | Crowd-sourced cleanup level. | Few · Some · Lots | `dishes`: `few`, `some`, `lots` | Proposed | D7 |

## 6. Social

| Term | Definition | UI label | Code name | Status | Ref |
| --- | --- | --- | --- | --- | --- |
| **Feed** | Stream of friends' Cooks and activity. | Feed | `FeedItem` | Agreed | S1 |
| **Reaction / comment** | Likes and replies on a feed item. | Like · Comment | `Reaction`, `Comment` | Proposed | S1 |
| **Made it too** | Responding to a post with your own Cook of the same recipe. | Made it too | — | Proposed | S1 |
| **Taste match** | % similarity between two users, computed **per category**. | "87% match · dinners" | `tasteMatch` | Agreed | S4 |
| **Dinner Duel** | A quick head-to-head game to pick tonight's meal. | Dinner Duel | `Duel` | Agreed | S5 |
| **Nudge** | A prompt to cook something: friends love it, it's been a while, tie-breakers. | "What to cook" | `Nudge` | Proposed | O4, O5 |
| **Visibility** | Who can see a recipe or Cook. | Private · Followers · Public | `visibility`: `private`, `followers`, `public` | Proposed (renamed from `friends` to match the follow model) | S11 |
| **Onboarding** | First-run flow: pick tastes, rank 10 dishes, import, find friends. | — | — | Agreed | S9 |

## 7. Lists

| Term | Definition | UI label | Code name | Status | Ref |
| --- | --- | --- | --- | --- | --- |
| **List** | A collection of recipes. | — | `List` | Agreed | O1 |
| ↳ Made | Automatic: recipes you've cooked at least once. | Made | `kind: made` | Agreed | O1 |
| ↳ Top | Automatic: your best recipes by rank and number of Cooks. | Top | `kind: top` | Agreed | O1 |
| ↳ Saved | Recipes you've saved to try. | Saved | `kind: saved` | Agreed | O1 |
| ↳ Chef's kiss list | Automatic: recipes you rated Chef's kiss. | Chef's kiss | `kind: chefs_kiss` | Proposed | O1, R1 |
| ↳ Try again list | Automatic: recipes you rated Try again; recommended back to you to cook again. Leaves when a later Cook is Chef's kiss or 86'd. | Try again _(working name)_ | `kind: try_again` | Proposed | O1, R1, X6 |
| ↳ Custom list | A saved list you name. | _(user's name)_ | `kind: custom` | Agreed | O1 |
| ↳ Group list | A custom list shared with other users who can add to it. | Group list | `kind: custom`, `members[]` | Agreed | O1 |

## 8. Platform and release

| Term | Definition | Status |
| --- | --- | --- |
| **Stack** | React Native + Expo, one codebase. | Agreed |
| **Mobile first** | Design for phone screens first. | Agreed |
| **Mobile web** | The first build: the Expo app running in a phone browser, for the beta. No app-store accounts or review needed. | Agreed |
| **Beta** | Testing the mobile web build with a small group of invited users before the app stores. | Agreed |
| **Native apps** | iOS and Android builds for the app stores; after the beta. | Agreed (later) |

---

## Open items

Terms that block the data model until they're decided. See [`CLAUDE.md`](../CLAUDE.md): an "unclear" answer gets examples and scenarios, not just a re-ask.

- [x] **Friend model:** one-way follows, like Beli (decided 2026-12-08)
- [x] **Category list:** meal type for the beta
- [ ] **Comparison question** wording: test candidates with beta users
- [x] **Middle bucket** label: "Try again (with tweaks)" for now; final name from beta suggestions
- [ ] **Remix threshold:** when a variation becomes a remix; set later from beta data, none enforced in the beta
- [x] **Goal-based changes:** optional reason chips, once per Cook
- [x] **Where a ranking attaches:** the recipe. Your default version is set by the version head-to-head and Keep/Drop.

## Change log

| Date | Change |
| --- | --- |
| 2026-12-08 | First draft from the feature-planning doc and review notes. |
| 2026-12-08 | Friend model decided: one-way follows (Beli model). Added `Follow`, private accounts; visibility value `friends` → `followers` (Proposed). |
| 2026-12-08 | Comparison question: test in beta. Remix threshold: set from data, none enforced in the beta. |
| 2026-12-08 | Middle bucket → `try_again` ("Try again (with tweaks)"). Added Chef's kiss and Try again lists. |
| 2026-12-08 | Remake flow locked: Better/Same/Worse, version head-to-head, Keep/Drop, brand, reason chips. Rotation status moved to list management. Rankings attach to the recipe. |
| 2026-12-08 | Category = meal type for the beta; meal type + effort backlogged. |
| 2026-12-09 | Recipes open on your default version; added the new tweaks badge. |
| 2026-12-09 | "Top version" → **Most popular remixes** (ranked list); switch is Original · Mine · Most popular. `kind: top` removed. |
| 2026-12-09 | Remix labels are optional: only for versions made for a reason; others show key changes. |
| 2026-12-09 | Personal score: head-to-heads lead, make count is a capped bonus. |
| 2026-12-09 | Recipes open on step cards; classic view is a toggle. |
| 2026-12-09 | Import: AI only without structured data; rule-based step matching otherwise. |
| 2026-12-09 | Source: stored on every import, shown as a clickable credit; no blog content kept. |
