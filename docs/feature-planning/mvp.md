# MVP Feature Plan — Social Recipe App

_Last updated: 2026-12-08. Source: the "Social Recipe App — Feature Planning" doc and the notes left in it. Feature IDs (R1, X2, …) match that doc. Everything not in the MVP is in [`otherideas.md`](./otherideas.md). Terms, UI labels and code names are defined in the [glossary](../glossary.md)._

**Platform (decided):** React Native + Expo, mobile first. The first build ships as **mobile web** (the Expo app in a phone browser) for a beta with invited users; iOS and Android app-store builds come after the beta.

## What the MVP has to prove

A recipe app that wins on social mechanics, inspired by Beli for restaurants. People cook a recipe, log it, rank it, and share it; friends see it, save it, and cook it themselves. Recipe count is not the goal. The goal is the loop below, running end to end:

**Cook → log the Cook → rank it → share to the feed → friends react or save → a friend cooks it → repeat**

Logging a Cook is what everything else depends on: it records the photo, the changes you made, and the make count.

## MVP features at a glance

| Area | ID | Feature | Status |
| --- | --- | --- | --- |
| Core | C1 | Core loop (above) | New |
| Core | C2 | The **Cook** (one time you made something) is the unit of activity | Keep |
| Rating | R1 | Buckets after each Cook | Explore |
| Rating | R2 | Head-to-head comparisons, simplified | Explore |
| Rating | R3 | Placement in your ranked list | Refine |
| Rating | R4 | Make count feeds rank, with diminishing returns | Keep |
| Rating | R5 | Score display: rank + percentile + titles | Refine |
| Remix | X1 | Remixes as personal versions of a recipe | Keep |
| Remix | X2 | Most popular remixes: popular changes rise to the top layer | Keep |
| Remix | X3 | Changes shown inline (swap chips + stats) | Refine |
| Remix | X4 | Tap-to-log changes | Refine |
| Remix | X6 | My default version | Keep |
| Import | I1 | Recipe websites | Keep |
| Import | I2 | Instagram (beta) | New |
| Import | I3 | Photos (cookbook, screenshot, handwritten card) | New |
| Import | I4 | Paste text and share sheet | New |
| Import | I5 | One internal recipe format | Refine |
| Display | D1 | Ingredients inside each step | New |
| Display | D5 | Cook mode | New |
| Display | D6 | Cook mode captures changes for the log | Refine |
| Display | D7 | Summary card (crowd-sourced) | Refine |
| Social | S1 | Feed | Keep |
| Social | S4 | Taste match %, per category | Refine |
| Social | S5 | Dinner Duel | Keep |
| Social | S9 | Onboarding by ranking | Keep |
| Social | S11 | Privacy levels | New |
| Social | S12 | User-uploaded recipes | Keep |
| Organize | O1 | Lists: Made, Top, Saved | Refine |
| Organize | O4 + O5 | Social nudges and "bring it back" (combined) | Refine |

---

## Core

### C2 — The Cook

A Cook is one time you made a recipe. Recipes collect Cooks the way restaurants collect visits on Beli, and make count is simply the number of Cooks.

**What a Cook records in the MVP:**

| Field | Required? | Powers |
| --- | --- | --- |
| Recipe, or your version of it | Yes | Remix tracking (X1) |
| Date | Automatic | Make count, "last made", bring-it-back nudges (O5) |
| Bucket | Yes | Rating (R1) |
| Head-to-heads | Optional, can be skipped ("rank later") | Placement (R3) |
| Photo | Optional | Feed (S1) |
| Changes | Optional; pre-filled from cook mode | Remixes (X4, D6) |
| Quick ratings (effort, cleanup, leftovers) | Optional, one tap each | Summary card (D7) |
| Notes to self | Optional | Shown before your next Cook (X6) |
| Visibility | Defaults from settings | Privacy (S11) |

---

## Rating and ranking

**Design principle: head-to-heads must never feel unfair or too hard.** Beli wins on simplicity, but its comparisons are often unfair (very different restaurants and cuisines) and hard to answer. That makes the resulting scores less useful. This app keeps the speed but only compares like with like, and it relies on repeat cooking as a strong signal.

### R1 — Buckets

After a Cook, you tap one of three buckets:

| Bucket | Meaning |
| --- | --- |
| **Chef's kiss** | Loved it |
| **Try again (with tweaks)** _(working name)_ | Good, but not there yet. Optional chips for what you'd change (X4). The recipe goes to your **Try again** list. |
| **One-and-done** | Didn't like it; won't make it again |

**On a remake**, the question is **"Compared to last time?" Better / Same / Worse** (decided 2026-12-08):

| Was | Remake | Result |
| --- | --- | --- |
| Chef's kiss | Better | Stays Chef's kiss; moves up your list |
| Chef's kiss | Same | Stays; make-count bump applies |
| Chef's kiss | Worse | Stays Chef's kiss; moves down a little. Smaller dip if you dropped this Cook's changes, since the changes were the problem. |
| Try again | Better | "Chef's kiss now?" Yes / Not yet. Yes moves it to the Chef's kiss list. |
| Try again | Same | Stays Try again |
| Try again | Worse | Stays Try again; asks "86 it?" |
| One-and-done | Better | Moves to Try again |

**Version head-to-head:** only when this Cook differs from a version you've made before: *"Which did you like better: the original or this version?"* (or your previous default). The winner becomes your default version (X6); a tie keeps the current one.

**Rotation status** (Keep in rotation / Back-burner / 86 it) is **not** asked after a Cook. It's set when you manage your lists and recommended recipes, in a separate view (O1).

> [!TIP]
> **Highlight: Try again → Remix** _(working name; beta testers will suggest names)_
>
> **What it does:** every recipe you rate *Try again (with tweaks)* goes to a **Try again** list. The app recommends recipes from it to cook again, with the tweaks you noted and popular tweaks from other cooks shown inline (X3).
>
> **Goal:** this is how users first meet **Remix**. "Good, not great" becomes a reason to cook a dish again and make it your own, not a dead end. When a tweaked Cook is rated Chef's kiss, that version becomes your default (X6) and the recipe moves to your Chef's kiss list.
>
> **Beta:** shown as an in-app highlight card that asks testers what to call it. See [Beta UX tests](#beta-ux-tests).

### R2 — Head-to-heads (simplified for MVP)

- Use **one main comparison question** in the MVP. Which question is still undecided. Candidates: "Which would you rather make tonight?" / "Which would you rather eat again?"
- **Compare like with like.** Only pair recipes in the same category (meal type, e.g. weeknight dinner vs. dessert), and the same cuisine where possible.
- A **"can't compare"** button skips the pair and offers a more similar recipe.
- **"Too close to call"** is always available.
- The bonus-question bank and category boards are deferred (see `otherideas.md`).

### R3 — Placement

Keep placement short and forgiving:
- At most **2–3 comparisons** per log, then estimate the spot.
- You can **rank later**: the Cook waits in a "to rank" queue.
- **Ties are fine.** Rankings are subjective, and other signals (make count, remixes, friends) separate tied recipes over time.

### R4 — Make count

- **More makes and remixes bump a recipe up** your ranking.
- **Bumps have diminishing returns.** A recipe already in your rotation shouldn't climb on every single make.
- **Head-to-heads lead; make count adds a capped bonus** (decided 2026-12-09). Example: tacos made 20×, lasagna 2×, but you pick lasagna head to head → lasagna ranks above, tacos close behind. The cap's size gets tuned in the beta.
- **Two scoring tracks:**
  1. **Personal score:** what you like, from your buckets, comparisons, make count and remixes.
  2. **Discovery score:** for finding new recipes, using your tastes plus other users' rankings.

**On a repeat Cook:** the remake rating (Better / Same / Worse, R1) replaces a full re-rank.

### R5 — What a score looks like

- **Your list:** rank ("#3") plus percentile ("Top 10% of your Cooks").
- **Titles:** fun labels combined with the percentile, e.g. "House Classic · Top 5%". The MVP ships a small starter set; the full title catalogue is deferred.
- **No tiers** (top/middle/bottom shelf).
- **Community "make again" %:** wanted, but it needs comeback-rate data (R7, see `otherideas.md`).

**Where each score shows:**

| Screen | Shows |
| --- | --- |
| Your list / profile | Your rank, percentile, titles, make count |
| Recipe page | Your rank if you've cooked it, plus friends' signals |
| Feed post | The poster's bucket, and their rank or title |
| Dinner Duel cards | Titles and make count only, to keep picks quick |

---

## Remixes

Remixes are a central feature. The app tracks how a recipe varies from person to person, keeps each person's preferred version, and lets others see and try it.

### X1 — Remixes as personal versions

- **The recipe is the ranked unit.** Remixes count as Cooks and help the original recipe rank higher.
- **Each person can save a version** with "Save as my default version" (see X6).
- **Variations vs. new recipes:** there needs to be a clear line between small modifications (still the same recipe) and changes big enough to make a new recipe. _Proposal to confirm:_ a different main protein, a different cooking method, or 4+ ingredient changes makes a new remix; anything less is a variation.
- **Goal-based swaps need special handling.** People will swap ingredients to make a recipe "healthier" (lighter, vegan, low-sugar), and those may rank differently for reasons other than taste. Open question: tag them separately so they don't drag down the top version?

### X2 — Most popular remixes

- The ingredient and step changes people make most help promote the **top layer** of the recipe for everyone else.
- The original creator is always credited ("based on…").
- Opening a recipe shows a **switch: Original · Mine · Most popular** (decided 2026-12-09).
- **Most popular** shows a short ranked list of the most popular remixes (top 3–4). The first one opens by default; tap another to cook it.
- **Labels are optional.** Most remixes are just preference and show their key changes instead ("+ brown butter · less sugar"). A remix gets a label only when it's a version made for a reason: a diet reason chip ("Vegan", "Gluten-free") or a name its maker gives it.
- Beta popularity rule (Proposed): number of Cooks of that version, then how well they rated. The fuller promotion rule is in `otherideas.md` (X2+).

### X3 — Changes shown inline

Viewing the original recipe is different from remaking a dish with your preferred changes. The display must make clear which one you're looking at.

- **Swap chips** on ingredients, e.g. "sour cream [3 swaps]". Tap to see the alternatives.
- **Stat highlights shown up front**, e.g. "¾ cup sugar: 64% of cooks", so people know what they need while prepping.
- The **Original · Mine · Most popular switch** at the top (from X2).

### X4 — Logging what you changed

| Input | MVP? |
| --- | --- |
| Tap chips on each ingredient (Swap · Skip · More · Less) plus Add, Method, Time/temp | Yes |
| Popular swaps in one tap ("Greek yogurt for sour cream, 41%") | Yes |
| Captured in cook mode (D6) | Yes, optional, so the screen isn't too busy |
| "Your usual": changes you always make, pre-applied | Yes, via your default version (X6) |
| Brand: optional field on an ingredient ("Rao's") | Yes |
| Free text: only in the optional note | Yes |
| Free-text parsing | No |
| Voice | Not MVP |

**Flow (decided 2026-12-08):**
1. **Capture:** tap an ingredient → Swap / More / Less / Skip, or + Add. Swaps get a type-ahead box with popular suggestions. In cook mode this is one tap with no questions (D6).
2. **Keep or drop:** at the end, each change shows **Keep ✓ / Drop ✗**. Kept changes go into your default version. Dropped ones are recorded as *tried, not recommended*. This handles "tried some mods but wouldn't keep them all".
3. **Why (optional, once per Cook):** *"What were these changes for?"* Pick reason chips; tag a single change differently only if you want. Nobody has to give a reason per change.
4. **Rate:** bucket on a first Cook; Better / Same / Worse on a remake (R1).
5. If you cook your default version unchanged, there's nothing to log.

**Reason chips:** grouped by what they tell us about whether a change makes the recipe better. The goal is to optimize each recipe, not just track personal preferences.

| Group | Chips | How it's used |
| --- | --- | --- |
| **To improve it** | Better flavor · Better texture · Fixed a problem | Counts toward optimizing: do Cooks with this change rate higher? Winners rise toward the top version (X2). |
| **Out of necessity** | What I had · Faster / easier · Budget | "Did it still work?": did the rating hold up? Builds a safe-swaps list; doesn't push the top version. |
| **For a diet** | Vegan · Vegetarian · Gluten-free · Dairy-free · Lighter | Builds labeled versions ("vegan version"). Compared only with Cooks of the same version. |

### X6 — My default version

Your saved version of a recipe. It is shown before you cook the recipe again, along with your notes to self. For example: "With thighs: Chef's kiss (3 Cooks). With breasts: One-and-done (1 Cook). Note: less salt."

**Open questions** (also asked in the doc's comment thread):
1. ~~Set by tap only, or suggested?~~ **Answered:** set automatically by the version head-to-head on a remake (R1) and by Keep/Drop on changes (X4). You can still save one by hand.
2. ~~Default first, or top version with your changes inline?~~ **Answered:** your default version opens first. A **new tweaks badge** ("3 new popular tweaks") links to Most popular. The Original · Mine · Most popular switch is always available.
3. ~~Tag goal-based swaps separately?~~ **Answered:** yes, via the optional reason chips (X4).
4. Confirm the variation vs. new-remix threshold (X1).
5. ~~Frequency vs. head-to-head?~~ **Answered:** head-to-heads lead; make count adds a capped bonus (R4).

---

## Import

Import is arguably the most important feature, and the cold-start fix: nobody will hand-type 30 recipes.

| ID | Route | MVP scope |
| --- | --- | --- |
| I1 | Recipe websites | Paste or share a link. Read the structured recipe data (schema.org), with AI parsing as a fallback. Only the recipe is kept, never blog content. Then a review screen. |
| I2 | Instagram | **Beta.** Caption plus video transcript, with amounts marked "estimated" for the user to confirm. TikTok and YouTube later. |
| I3 | Photos | Cookbook page, screenshot, handwritten family card. Keep the original image of handwritten cards. |
| I4 | Paste text, share sheet | Yes. Voice dictation, browser extension, email forward and bulk import are later. |

**What we keep (decided 2026-12-09):** only the recipe: ingredients, amounts, steps rewritten as step cards, times and temperatures. **Never blog content**: no story text, no photos, no copied prose. That's the point of the app: keep the recipe, make it, and track changes with friends.

**Source link:** every imported recipe stores where it came from as metadata. It shows as a credit ("From Smitten Kitchen") with a clickable link on the recipe and in recipe lists. The link opens outside the app. _Get a lawyer's check before a public launch._

**Parsing approach (decided 2026-12-09):**
- **Site has structured recipe data (schema.org):** no AI. The ingredients and steps are matched to each other by rules: find each ingredient's name in the step text ("Add the **garlic**" → "3 cloves garlic") to build step cards.
- **No structured data** (blogs without it, Instagram, photos, pasted text): AI parses the recipe and builds the step cards.
- **Rule matching will miss some things**: an ingredient no step names ("salt to taste"), or split amounts ("half the oil"). Unmatched ingredients show on the first card as "You'll also need", and the review screen lets the user move them.
- **Beta check:** track how often rule matching misses. If step cards from structured sites are often wrong, consider AI for those too.

### I5 — One internal recipe format (needs a brainstorm)

Every import becomes the same structure. This structure is what makes step cards, cook mode and remix tracking possible. Two goals:
1. **Easy to follow:** each step knows the ingredients and amounts it uses.
2. **Easy to track changes:** e.g. *my* cook time, *my* ingredient swaps.

| Level | Fields |
| --- | --- |
| Ingredient | Amount, unit, item, prep ("diced"), group ("for the sauce"), optional flag, known swaps |
| Step | Text, the ingredients it uses **with the split amount** (e.g. oil used twice: 1 tbsp at the start, 1 tbsp at the end), timers, temperature, active vs. waiting time |
| Recipe | Yield, active and total time, cuisine, meal type, diet tags, source and credit |
| Personal layer | Your changes, your cook times, your notes: stored per user, on top of the recipe |

Auto-tag cuisine, meal type and main protein on import. These tags drive like-with-like comparisons (R2) and taste match (S4).

---

## Display and cook mode

### D1 — Ingredients inside each step

Each step shows exactly what it needs, with no scrolling back up to the ingredient list:

> **Step 3 · Build the sauce**
> 2 tbsp butter · 3 cloves garlic, minced · ½ cup cream
> Melt the butter over medium heat. Add the garlic and cook 1 minute, then stir in the cream. [Timer: 1 min]

**Default view (decided 2026-12-09):** recipes open on **step cards**. A toggle switches to the classic view (full ingredient list, then steps) for shopping and prep. Cook mode always uses step cards.

### D5 — Cook mode

- One step per screen, with big text and a progress bar.
- The screen stays on.
- Timers are taken from the step text, and several can run at once.
- Amounts scale to the chosen servings.
- Swap toggles let you change an ingredient mid-cook.

### D6 — Cook mode captures changes

Changes can be captured **in real time with chips or cards** while cooking, or **at the end**. Capture is optional, so cook mode stays clean: one tap, no reasons asked. Finishing opens the Cook log with your changes pre-filled, where you mark Keep/Drop, add an optional reason and rate (X4).

### D7 — Summary card

Keep it simple: a couple of options for each field, crowd-sourced from quick taps when people log a Cook. For example, effort becomes an aggregate of how users rated it, rather than an author's guess.

| Field | Options |
| --- | --- |
| Time | Active / total |
| Effort | Easy · Medium · Project (aggregate of users' taps) |
| Dishes to wash | Few · Some · Lots |
| Friends | "Made by Sam and Alex" |

---

## Social

| ID | Feature | MVP scope |
| --- | --- | --- |
| S1 | Feed | Friends' Cooks with photo, bucket, rank or title and changes. Like, comment, save, "made it too". |
| S4 | Taste match % | Computed **per category** (e.g. dessert vs. dinner), since tastes differ by category. Used to suggest recipes. |
| S5 | Dinner Duel | Quick head-to-head to pick tonight's meal, drawn from Saved, your Top list and friends' recent Cooks. The winner opens in cook mode. |
| S9 | Onboarding | Pick cuisines and diet needs, rank 10 dishes you've made, import a few recipes, find friends. Goal: a non-empty profile and feed in the first session. |
| S11 | Privacy | Private, friends or public, per recipe and per Cook. Family recipes can stay private. |
| S12 | User-uploaded recipes | Anyone can publish a recipe for others to cook, rank and remix, with credit carried through remixes. |

---

## Organizing

### O1 — Lists

**MVP default lists:**

| List | How recipes get there |
| --- | --- |
| **Made** | Automatically, on your first Cook |
| **Top** | Automatically, from your rank and number of Cooks |
| **Saved** | You save recipes from the feed, a rec or an import |
| **Chef's kiss** | Automatically, when you rate a Cook Chef's kiss |
| **Try again** _(working name)_ | Automatically, when you rate a Cook *Try again (with tweaks)*. Recommended back to you to cook again; the entry point to Remix (see the R1 highlight). Leaves the list when a later Cook is Chef's kiss or 86'd. |

**Managing your lists** is a separate view where you set each recipe's **rotation status**: Keep in rotation / Back-burner / 86 it. It controls what gets recommended to you. It isn't asked after a Cook.

You can also make **custom saved lists** and share them with other users as **group lists**.

### O4 + O5 — Social nudges and "bring it back" (combined)

This is the social-engineering piece. Ranked nudges that get people to try something:
- **Friends love it, you haven't tried it.**
- **It's been a while:** a high-ranked recipe you haven't made lately.
- **Tie-breakers from friend disagreements:** when two of your recipes tie, friends' rankings separate them.
- Hidden gems (high make-again rate, few Cooks) once there's enough data.

Delivered as a "What to cook" section and inside Dinner Duel. Push notifications (S7) come later.

---

## Open questions blocking specs

- [ ] App name
- [x] Stack: **decided**: React Native + Expo, mobile first, mobile web beta before the app stores (see [glossary §8](../glossary.md#8-platform-and-release)).
- [x] Glossary open items: all decided except the comparison question (beta test) and remix threshold (beta data). See [glossary](../glossary.md#open-items).
- [x] Middle bucket: **Try again (with tweaks)** for now (R1). Final name to come from beta tester suggestions.
- [ ] Main comparison question (R2): test wordings in the beta
- [x] Category list (R2, S4): meal type for the beta (see glossary)
- [ ] Remix vs. variation threshold (X1): set from beta data
- [x] Goal-based swaps: reason chips (X4)
- [x] The five My default version questions (X6): answered; #4 waits on the remix threshold
- [x] AI parsing for import (I1): only when a site has no structured data; rule matching builds step cards otherwise
- [x] Copyright (I1–I4): keep only the recipe (no blog text or photos); source link stored as metadata, shown as a credit, opens outside the app. Legal check before a public launch.
- [x] Default recipe view (D1): step cards, with a toggle to classic

---

## Beta UX tests

Things to test with the beta group (later, once the core loop works):

| Test | What we learn | How |
| --- | --- | --- |
| **Try again / Remix naming** | What to call the middle bucket and its list, and whether testers understand that it leads to remixing | An in-app highlight card (below), plus usage: how often Try again recipes are cooked again |
| Comparison question wording | Which head-to-head question feels fair and fast | Split testers across 2–3 wordings (see glossary) |

**Highlight card draft** (shown the first time someone rates a Cook *Try again*):

> **New: your Try again list** 🔁
> Recipes that were good-not-great land here. We'll remind you to cook them again, with your tweaks and other cooks' favorite tweaks, until one becomes a Chef's kiss.
> **What would you call this?** [ suggestion box ] · [ Send ]
