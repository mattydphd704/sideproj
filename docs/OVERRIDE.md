# /override, /prod-push and the ops tracker

| | |
|---|---|
| **Status** | **DRAFT v1 for TPM approval** (2026-12-08). Nothing built yet. |
| **Asked by** | TPM, 2026-12-07: "an /override function that lets the admin add/modify/etc a list, users, etc. on the back-end … a separate command … a separate workflow tracker … push to prod with a preview-review option". |
| **Decided so far** | OV-D1 claims rule (below, TPM's words); OV-D2 staging copy of prod for the preview; OV-D3 tracker on the `admin` branch; OV-D4 /override may add people with no PIN (changes G47, below). |
| **Builds on** | ADMIN_PROTOCOL.md (plan → approve → apply, audit log), the `admin-requests` skill, RELEASES.md (gate REL-01 to REL-12). |

---

## 1. What you get

| Command | What it's for | Who uses it |
|---|---|---|
| **`/override`** | Back-end changes the app doesn't offer: lists and items, people, claims, groups, on prod or dev | You ask, I plan, you approve on a card, I apply |
| **`/prod-push`** | Push to prod: scope → gate → **preview on staging** → your review → deploy → live checks → log | You ask, I run it, you approve at two points |
| **`/admin-requests`** | Unchanged: group requests and PIN resets | As today |

All three follow the same rule: **nothing changes until you've approved a plan on a card**, every change is in the server's audit log, and a names-free row goes on the **`admin` branch** tracker (§6).

---

## 2. /override: what it can do (admin protocol 1.3)

New operations, added beside the existing ones (ADMIN_PROTOCOL §4.1). People are named by their display name in the group, items by their ID from a read (§2.2).

| Operation | What it does | Warns when (OV-W) |
|---|---|---|
| `member.add` with `"as": "added"` | Adds people **already in the group, no PIN** (`joined_via = 'override'`). They show in the group at once, can have items, can be chosen in "Only these people", and count for fair share. **Allowed on prod, only through /override** (OV-D4). | W1: until they sign in, whoever first picks the name on Join becomes them |
| `member.rename` | Changes a display name | W2: they're signed in somewhere (they'll see the new name on next refresh); name taken (refused) |
| `member.remove` *(exists)* | Removes a person: deletes their items, releases their claims (claimers get a "no longer on the list" note), signs them out | W3: lists what goes and how many people get a note (counts only, see §3) |
| `item.add` | Adds one or many items to a person's list (bulk: a list of names, with optional link, notes, "something like this", star, who can see it) | W4: the person is joined and active (the items appear on their list without them doing anything) |
| `item.edit` | Changes an item's name, link, notes, type, star or who can see it | W5: someone is getting it (they see **Updated**); W6: narrowing who can see it hides it from someone getting it |
| `item.remove` | Moves an item to Removed (restorable) or deletes it for good | W7: someone is getting it (they're told it was removed, as in the app) |
| `claim.release` | Releases the claim on an item, so it's available again | W8: the claimer had marked it **Bought** |
| `claim.reassign` | Moves a claim to another person in the group, keeping Bought and purchase details | W8, and W9: the new person already claims it or is the owner (refused) |
| `group.rename` | Renames a group | W2-style: members see the new name on refresh |
| `override.whoami` | Records **which person you are** in a group (§3) | — |

Each one is planned first (shows exactly what will change, with warnings), then applied once after your card. Plans go stale if anything changes in between, as today.

### 2.1 Bulk lists
"Add these 12 items to Grandma's list" is one `item.add` with a list. The plan shows the count and the first few names; the card shows all of them.

### 2.2 Reads
`npm run admin -- --env prod lists <groupId>` shows every person's items with IDs, and claims **as allowed by §3**. Reads never change anything.

---

## 3. Claims and you (OV-D1, the TPM's rule)

> "In the event that I'm not a member of a group, I can have full visibility … In the event that I'm a member of a group, I should be able to add items for people, add people without them setting up a PIN, remove people (releasing their claimed items), re-assign or remove items people claimed. The only scenario where this is a problem is if I will become aware of something someone else has claimed for an item in my list. That's the only scenario that requires a warning first."

How it works:
- **You tell /override who you are once per group** (`override.whoami {group, name}`, stored on the server in a new table `admin_self`, migration 0009). Until then, /override treats a group as "unknown" and applies the member rule (safer).
- **Groups you're not in:** reads and plans show everything, claims included.
- **Groups you're in:** everything is visible **except anything about claims on your own list**. For your own items, reads show nothing about claims (not even "claimed" or "not claimed"), exactly like My list in the app.
- **Anything that would reveal a claim on your own list** (a read of your list's claims, releasing or reassigning a claim on your item, removing or editing your own item that someone is getting, which would show W5/W7) **stops with a warning card first**: "This will show you who is getting items on your list. Continue?" Only "Yes, show me" lets it run; otherwise the plan is made without that information, or refused if it can't be.
- Claims on **other people's** items in your group: visible, changeable, no warning.
- The audit log and the tracker never record who claimed what on your list.

---

## 4. First sign-in for someone added by /override (OV-D4)

They choose their name on the Join screen as today. Because no PIN is set yet, they create one (as for a "not joined yet" name), and see first:

| ID | Where | Text |
|---|---|---|
| C-JOIN-40 | Title above the PIN boxes, for a person added by the organiser | You've been added to {groupName} |
| C-JOIN-41 | Under it | The organiser added you to this group. Create a PIN so only you can get in as {name}. |
| C-JOIN-42 | Extra line when items are already on their list | {n} items are already on your list. You can change or remove them. |
| C-JOIN-43 | Same, for one item | 1 item is already on your list. You can change or remove it. |

Then the normal PIN and hint steps, and they're in. (Interaction map §1.2 gets these rows; wording sync test UI-13 keeps them honest.)

**G47 changes to:** "On prod, every person joins themselves **or is added by the admin through /override**; the app has no shortcut, and the dev-only default PIN is never allowed. A person added by /override creates their own PIN on first sign-in." REL-10 is updated to check that `as: "joined"` (the dev workaround) is still refused on prod and `as: "added"` is accepted only through the admin protocol.

---

## 5. /prod-push with a preview on staging (OV-D2)

A third environment, **staging**: Worker `giftlist-staging`, database `giftlist-staging`, address `giftlist-staging.mcjdonovan.workers.dev`, `APP_ENV = "staging"`, Comment tool off, no scheduled jobs.

| Step | What happens | Your part |
|---|---|---|
| 1. Scope | I list what's going (features, bugs, comments) from the tracker | — |
| 2. Gate | REL-01 to REL-12 checked and recorded | Answer any open gate question |
| 3. **Preview** | I export prod → wipe staging → load the copy into staging → deploy the candidate to staging → give you a **preview link** | — |
| 4. **Your review** | Open the link: you're signed in **as yourself** on a copy of your real group, on the new version. Tap around freely; nothing reaches prod. | **Approve** or **Needs changes** (card) |
| 5. Deploy | Export prod again → deploy to prod → live checks | — |
| 6. Clean up | Wipe staging (no copy of real data is left there) → log the push on the `admin` branch | — |

**Signing in on staging.** PINs from prod don't work on staging (each environment has its own secret, and prod's is never copied). Instead, /prod-push asks staging for a **one-time preview link** that signs you in as **your own person** in your group (from `override.whoami`), valid 15 minutes and usable once. It exists only when `APP_ENV` is `staging`; prod and dev refuse it (404). It never signs you in as anyone else, so the preview can't show you claims on your list.

**Needs a one-time Cloudflare setup:** a staging database and Worker (same token, same account), a staging admin key (you create it, like prod's), and the staging host added to this environment (approval card).

---

## 6. The tracker on the `admin` branch (OV-D3)

The `admin` branch (log-only, never merges with code) becomes the ops tracker:

```
admin branch
├── README.md
├── TRACKER.md          one table: every open and recent item (override, request, push), its status and links
├── ADMIN_LOG.md        (existing) one row per applied change set
└── pushes/
    └── prod-push4.md   scope, gate, preview review, deploy log, retro (one file per push from now on)
```

- **Names-free, always** (G38): IDs, types, counts and states only. Real names and codes stay in chat and on the server.
- **RELEASES.md** on the working branch keeps pushes 1–3 as history and points to the `admin` branch for push 4 onward. The deploy guard (`scripts/prod-guard.mjs`) reads the go-ahead from `pushes/prod-pushN.md` on the `admin` branch instead.

---

## 7. Build plan and tests

| Part | Work | Tests |
|---|---|---|
| Server | Protocol 1.3 ops (§2), `admin_self` (migration 0009), claim redaction (§3), `joined_via = 'override'` + first-sign-in flag, staging-only preview sign-in | ADM-30 to ADM-45: each op's plan/apply/stale; every warning; **privacy: a read or plan in a group where you're a member never contains a claimer of your items unless revealed** (proved by breaking it); preview sign-in 404 on prod and dev, one use, 15 minutes, only your own person |
| App | Join screen first-sign-in message (§4) | UI-42: added person → message → PIN → in; with and without items |
| CLI | `lists`, reveal confirmation, `--env staging` | — |
| Skills | `.claude/skills/override/`, `.claude/skills/prod-push/` | Dry run of each on dev |
| Staging | Worker + database + key (setup, once) | REL-13: staging is wiped after each push |
| Docs | ADMIN_PROTOCOL 1.3, G47/REL-10, interaction map §1.2, DEV_ENVIRONMENT (staging), TEST_PLAN | UI-13 wording sync |

Order: server + tests → app message → CLI and skills → staging setup → first real use on dev, then prod.

## 8. Decisions needed (one at a time)

| # | Question | Recommendation |
|---|---|---|
| OV-1 | Approve this design (§1–§7) as the build plan? | Approve |
| OV-2 | Wording C-JOIN-40 to 43 (§4) | As written |
| OV-3 | Staging setup: OK to create `giftlist-staging` (Worker + database) with the current token, and you create a staging admin key? | Yes |
