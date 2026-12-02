# Backlog

Ideas and features deliberately deferred past v1 (the MVP, see MVP.md). **B-021 to B-026 are open MVP questions that must be decided before prod (REL-11).** Moving an item into scope requires TPM approval. When an item is promoted, it either gets a PR-nnn entry in `PR_TRACKER.md` or is added to the brief.

| | |
|---|---|
| **Last updated** | 2026-11-21 |

| ID | Item | Source | Notes |
|---|---|---|---|
| B-001 | **Per-group admins.** The global admin delegates admin rights for one group, e.g. "make my sister admin of her group". | Brief Q22 | v1 has a single global admin. The v1 data model won't block this. |
| B-002 | Rotate a group's code, e.g. if it leaks. | Brief Q4 (not selected for v1) | |
| B-003 | Rename a group, or delete a group, from the UI. | Brief Q4 (not selected for v1) | In v1, the admin does this by hand if needed. |
| B-004 | Email or push notifications. | Brief §6 | |
| B-005 | Real-time dashboard updates. | Brief Q14 | v1 auto-refreshes about every 30 seconds. |
| B-006 | Payment or purchase integration with retailers. | Brief §6 | |
| B-007 | Native mobile apps. | Brief §6 | |
| B-009 | **Retention and cleanup.** How long claimed items, tombstones and archived items are kept. | TPM, brief v0.7 | Deferred on purpose. |
| B-010 | **Group and PIN lifecycle.** In v1, groups and PINs persist indefinitely. Revisit expiry, PIN rotation and inactive groups. **Since G55 (2026-12-02) this is also where data clean-up happens:** items are never deleted automatically; when a group expires, its data is cleared. | TPM, brief v0.7 | TPM flagged that this will need changing. |
| B-011 | **Auto-archive** a group's lists after 12 months. The clock basis is still to be decided. | Brief Q31 | Not in v1. Will be applied retroactively to existing groups, so the v1 archive batches must keep their dates. |
| B-012 | **Exact fair-share check.** Run the fair-share check and the claim together, so near-simultaneous claims can't skip a warning. Likely approach: one Durable Object per group (architecture AD-06, option 3). | TPM A3 | Only if PR-003 testing shows the timing problem matters. Unlikely at launch. |
| B-013 | **Removed members' records (G12).** Decide between keeping a removed member's record (marked `removed`, name freed, PIN and tokens cleared) or deleting it completely, including privacy and retention rules. | Schema G12 | v1 interim: keep it, marked `removed`. Related to B-009 and B-010. |
| B-014 | **Items left with no viewers (G13).** What happens to a "specific members" item when every member it was shared with has been removed. | Schema G13 | v1 interim: only the owner can see it, with a note "No one can see this item". Options for later: switch it to everyone, or ask the owner. |
| B-015 | **Already-signed-in browser opening an invite link (was prototype SC-11).** Today it goes straight into the group with "You're already in…". Revisit once each person's home screen exists, so it lands there. | TPM review round 3 | Behaviour built and tested (UI-03); removed from the prototype as not needed visually. |
| B-016 | **Done 2026-12-02: the real My list, Everyone and My claims replace the preview.** *(2026-12-01: the placeholder is replaced by the Sections 2–4 preview screens, landing on My list; done for real when Section 2 is built.)* **Replace the "inside the group" placeholder with each person's home screen.** Joining, signing in and approved requests currently land on a placeholder. | TPM review round 3 | Comes with Section 2 (My list) and the dashboard. |
| B-017 | **Admin screens** (UI_TASK_MAP §3.5, T-50 to T-59) behind **Cloudflare Access** (ADR-04, AR-04). They would call the admin protocol's plan and apply endpoints. | TPM, 2026-11-21 (G34, ADR-17) | Not needed for now: admin work goes through the admin protocol from the Claude session. |
| B-018 | **Purchase details after Bought** (PR-009): link, store, order number, amount spent; only the claimer sees them. | TPM comment P1-4; deferred 2026-12-02 (G48) | Designed and shown in the dev preview; schema sketch in DATA_SCHEMA §7a. |
| B-019 | **Item photos** (PR-010): add a photo from the camera, photos or computer, on items and off-list gifts. | TPM comment P2-8; deferred 2026-12-02 (G48) | Needs Cloudflare R2 (AR-10) and an ADR; privacy rules in PR_TRACKER. **Reported as BUG-012 on prod (TPM, 2026-12-02): to be resolved.** |
| B-020 | **Typing a price** on an item (optional, in the group's currency), shown to everyone who can see the item. | TPM, 2026-12-02 (G54) | Until then prices can go in "Describe it"; auto-fill (PR-002) may also fill prices later. |
| B-021 | **Archive and restore** a group's lists, and **Re-add** from Last season (FR-2.8, FR-7.3, FR-7.4; admin protocol 1.2). | MVP-Q1 (MVP.md §3) | **TPM, 2026-12-02: after the MVP.** Last season stays hidden until then. |
| B-022 | **Auto-fill** of name, price and picture from links (FR-3.1b, PR-002; needs AR-03). | MVP-Q2 | **TPM, 2026-12-02: after the MVP** (experiment PR-002, needs AR-03). |
| B-023 | **Change my PIN** (PR-004) and **Sign out / switch person** (PR-006). | MVP-Q3 | **TPM, 2026-12-02: split.** In the MVP: **Sign out of this group on this device**, with a message that the group code and PIN are needed to get back in; and **forgotten PIN = an in-app \"Ask for a PIN reset\" request** to the admin (the MVP sign-in rule: link or code → choose or add your name → create a PIN). After the MVP: **Change my PIN**. Both MVP parts are mapped for TPM approval before building. |
| B-024 | **Extra protection for 4-digit PINs** (G30: lock a name after 3 lockouts in a day until the organiser resets it). | MVP-Q4 | **TPM, 2026-12-02: after the MVP.** Today's limits stay (5 wrong PINs → 15-minute lock; network and code limits). |
| B-025 | Getting-in details **G31** ("Already here" line on the Join screen) and **G32** (pre-choose "No, I'm new here" in an empty group). | MVP-Q5 | **TPM, 2026-12-02: review the Getting-in set-up workflow first** (changes expected); then update the workflow and docs. |
| B-026 | **Testing as others without real names** (PR-005: test personas or a "view as" preview). | MVP-Q6 | **TPM, 2026-12-02: after the MVP** (test-only). |
| B-027 | **TOP PRIORITY (security) after the MVP: stronger PIN recovery.** Email or link recovery (Cloudflare Email Service: Workers Paid, 3,000 emails a month included, needs a sending domain of our own; collecting email addresses changes NFR-5/NFR-6), or a recovery code. Goal: nobody with only the group code can reset someone else's PIN, without relying on the admin. | TPM, 2026-12-02 (S-2) | MVP uses §7.4 A + B. |
| B-028 | The group's creator removes a name they added by mistake (while "Not joined yet"), from People. | TPM, 2026-12-02 (S-3) | Admin only for the MVP; refine later. |
| B-008 | *(Related candidate: PR-008 off-list gifts, private to one giver, in the dev preview.)* **Group ideas.** Members suggest gifts for someone that aren't on that person's list. Hidden from the recipient, and claimable. | Brief Q15 | |
