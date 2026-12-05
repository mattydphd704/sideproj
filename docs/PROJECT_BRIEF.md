# Project Brief: Gift List Tracker (working title)

| | |
|---|---|
| **Status** | v1.13, approved by TPM (UI review rounds 1–3; admin protocol, ADR-17; fair-share threshold G45; dev review rounds P1–P2; prod joining rule G47) |
| **Last updated** | 2026-11-21 |
| **Phase** | Build and review on dev: Section 1 (Getting in) built; admin protocol built (ADR-17); Sections 2–4 as preview screens under TPM review (comment rounds P1–P2) |

### Revision history
| Version | Change |
|---|---|
| v0.1 | First draft from the TPM's requirements. |
| v0.2 | Added the TPM's answers to Q1, Q2, Q4 and Q5: claims hidden from the owner, PIN recovery, operator-only group creation, admin scope. Added new follow-up questions Q19 to Q23. |
| v0.3 | Q20 and Q21 resolved. Proposed an in-app group request flow with no email (Q19). Added invite links. TPM is reviewing the remaining defaults one by one. |
| v0.4 | Q19, Q3, Q6, Q7 resolved. Q8: item modes (Exact product / Giver's choice), multiple links per item and auto-fill (a spike, PR-002). Q9: partial claims tracked as PR-001. Q10: claim, unclaim and purchased. Q11: claims kept and changes flagged. Created `GLOSSARY.md` and `PR_TRACKER.md`. |
| v0.5 | Q12, Q13, Q14, Q22, Q23, Q24, Q25 resolved. Created `BACKLOG.md`. |
| v0.6 | Q15, Q16, Q18, Q26 resolved. Added the admin "expire lists" action and unlimited item stars. Nothing blocks architecture except TPM approval. |
| v0.7 | Added fair-share alerts (FR-6). Replaced "expire lists" with soft delete, permanent delete and archive (FR-7). Groups and PINs persist. Auto-archive after 12 months. Q27 resolved. New questions Q28 to Q31. |
| v0.8 | FR-6 marked as initial logic to be tuned in test (PR-003). The admin can restore archived lists using archive metadata. Q27 to Q30 resolved. Auto-archive (Q31) moved to the backlog (B-011). Created `BUGS.md`. |
| v0.9 | Glossary field decisions G1 to G11 applied. Giver's choice items have up to 5 links. Each group has a currency. |
| v1.13 | **MVP defined (TPM, 2026-12-02, G56):** §0 points to MVP.md; everything built and planned for the current build is the MVP; archive/restore, auto-fill and a few PRs are open MVP questions. |
| v1.12 | **G55:** no automatic deletion: removed items stay until restored or deleted forever by the owner; data clean-up comes with group expiry (B-010). FR-7.1–7.4, NFR-10, success criterion 8. **G54:** typing a price goes to the backlog (B-020). |
| v1.11 | **G53:** remove, restore, delete forever and what others see are built in the same step as My list, Everyone and My claims. |
| v1.10 | **G52:** item order: starred first, then newest first (FR-3.5). |
| v1.9 | **G51:** item fields: "What is it?" (the name everywhere), optional link shown on every view, one optional "Describe it" box (FR-3.1, FR-3.1a). |
| v1.8 | **G49:** My list, Everyone and My claims go real together; nothing is pre-filled. **G50:** FR-4.3 freshness: own changes instant, latest on every tab switch, others' changes within 5 seconds. |
| v1.7 | **Q32 decided (TPM, 2026-12-02, G48):** off-list gifts (PR-008) join v1 as **FR-5.9**; purchase details (PR-009) and item photos (PR-010) wait until after v1 (backlog B-018, B-019). FR-3.6 reads accordingly. |
| v1.6 | Review round P3: bought items grouped below claimed ones (FR-5.3); photos on off-list gifts too (§4a PR-010). |
| v1.5 | Documentation audit (2026-12-02). **FR-1.12 prod joining rule (G47)**, enforced by the server; test/beta workarounds (G41, G42) marked as never allowed on prod. Decisions from dev review rounds P1–P2 folded into FR-3 to FR-5 (picture spot, item details from Everyone and My claims, My claims shows every person, confirmation before un-getting something bought). New **§4a candidate features** PR-008 to PR-010, in preview, not yet in v1 scope. Q17 resolved; next steps updated. |
| v1.4 | **FR-6 fair-share threshold changed by the TPM (G45, review round P2):** a warning only when the person has at least 5 items and the claimer would have at least 3 and at least 60% of them. Replaces the "waiting givers × buffer" rule; the per-group buffer no longer applies. |
| v1.3 | No admin screens for now (G34). The admin works through the **admin protocol** (plan → review → apply) with an **admin key** instead of signing in to an admin area (roles, FR-2, NFR-7; ADR-17, `ADMIN_PROTOCOL.md`). Admin screens are backlog B-017. |
| v1.2 | TPM UI review round 3: the Join screen's dropdown lists everyone in the group. Returning people choose their name and enter only their PIN, with "I don't have a PIN yet" / "I can't remember my PIN" help after a wrong PIN. New people who type a name already in use are asked "Is that you?" (FR-1.7, FR-2.2, FR-1.11). |
| v1.1 | TPM UI review round 1: PINs are exactly 4 numbers, shown while typing, with an optional hint (FR-1.4, FR-1.7, NFR-4, G29). The pre-added names dropdown shows only people who haven't signed in yet (FR-2.2). Open security trade-off G30. |
| v1.0 | NFR-9 is now advisory (architecture AD-06; the exact version is backlog B-012). Invite links use the `/j/<code>` short path (FR-1.10). |

## 0. MVP
The **MVP** (first release to prod) is defined in **[MVP.md](MVP.md)**: features M1–M14, how they're accepted (REL-11), open questions MVP-Q1 to Q6, and what comes after prod. Requirements below marked as built or decided for this build are MVP unless MVP.md says otherwise.

## 1. Problem

Groups of people, such as families or friends, swap gifts. Each person wants to share a wish list. Everyone else wants to see what is still available and avoid buying the same gift twice. Existing tools make people sign up for accounts, which is a barrier for casual, occasional use.

## 2. Goal for v1

A web-hosted app where a group shares gift lists and coordinates who buys what. No sign-up or login. A shared **group code** grants access, and the browser remembers who you are. A personal PIN is used only to recover your identity on a new device.

## 3. Roles

| Role | Description |
|---|---|
| **Admin (operator)** | The TPM. The only person who can create groups in v1. Can add and delete members in any group, and can be a member of a group with their own list. Works through the **admin protocol** with a secret **admin key** (ADR-17); admin screens are deferred (B-017). |
| **Member** | Joins a group by entering its group code, a display name and a PIN. Can see every other member of the group by name. |
| **Visitor** | Someone without a group code. Can submit a "Create new group" request for the admin to handle. |

## 4. Functional requirements

### FR-1: Groups and access
- FR-1.1: Only the admin creates groups. Creating a group generates its **group code**.
- FR-1.2: **Group request flow (confirmed). Everything happens in the app.**
  1. A visitor chooses **"Create new group"** and enters a group name, their display name and a PIN. This is the same set-up as joining, so the requester is fully set up as the group's first member.
  2. Their browser shows a **"Waiting for approval"** screen and checks back automatically. The visitor doesn't need to do anything else.
  3. The request appears in the admin's queue. The admin chooses **Approve** or **Decline**.
  4. On approval, the requester's browser moves straight into the new group on their next visit, or immediately if the page is open. The requester never handles a code.
  5. Inside every group, an **"Invite people"** button shares a join link that has the group code built in, using the phone's share menu or copy-to-clipboard. Recipients tap the link, enter a name and PIN, and they're in. Typing the code by hand still works as a fallback. The link uses the short path in FR-1.10.
  - The app sends no email and collects no contact details.
- FR-1.3: Anyone with a group code can join that group.
- FR-1.4: On joining, the member enters a **display name** and creates a **PIN of exactly 4 numbers**, typed twice. The numbers are visible while typing. They can add an optional **PIN hint**: up to 40 characters, and it must not contain the PIN (G29).
- FR-1.5: The browser (cookie or local storage) remembers the member, so they don't need to enter their PIN on normal visits.
- FR-1.6: The PIN screen tells the user something like: *"You won't need this PIN every time. You'll only need it if you open your list on another device or after clearing your browser's cookies or cache."*
- FR-1.7: **Recovery:** On a new device, a member opens the invite link (or enters the group code), **chooses their own name in the Join screen's dropdown** and enters only their PIN. They can choose to see their PIN hint. After a wrong PIN they're offered "I don't have a PIN yet", which explains they're probably a different person with the same name and suggests a distinguishing name, and "I can't remember my PIN", which shows the hint and says to ask the organiser.
- FR-1.11: **Duplicate names:** a new person who types a name already used in the group is asked "Is that you?". Yes leads to entering that person's PIN. No asks for a name that tells them apart, for example "Alex B".
- FR-1.8: Members can see the names of all other members of their group.
- FR-1.10: **Invite link format.** Invite links always use the app's own short path: `https://<app-host>/j/<GROUPCODE>`, for example `…/j/K7QM-4XTR`.
  - Opening it goes straight to the join screen for that group, with the code already filled in.
  - The link is accepted with or without the dash, and in upper or lower case.
  - An invalid or unknown code shows a friendly error, without revealing whether a group exists, and counts towards the join rate limit (NFR-3).
  - Invite links are **never** sent through third-party URL shorteners. Shortening the app's home page is fine.
- FR-1.9: **Multiple groups.** One browser can belong to several groups. The member can see all their groups and switch between them. Each group has its own separate lists, claims and PIN.
- FR-1.12: **Prod joining rule (TPM, G47).** On prod, a person on a new browser always joins **themselves**: they open the invite link (or type the group code on Home; the link fills it in), **choose their name** under "Have you already been added?" (or "No, I'm new here" and type it), and **create their own PIN**, typed twice (FR-1.4). Someone who already has a PIN signs in by choosing their name and entering it (FR-1.7). On prod:
  - nobody is added **already joined** by the admin (the G42 test/beta shortcut): the server refuses `member.add` `"as": "joined"` when the environment is prod (test ADM-21);
  - nobody is given a **shared or default PIN** (the G41 beta workaround, PR-004), and nobody signs in as someone else to test (PR-005);
  - these are release items REL-09 and REL-10.
  - *Test and beta (dev only, G41/G42):* the TPM may add people already joined and use a default PIN, as described in TEST_PLAN §2.16a. These never carry over to prod; if dev data is promoted (REL-07), every person sets their own PIN again.

### FR-2: Admin
*In v1, every admin action below is an operation of the **admin protocol** (`ADMIN_PROTOCOL.md`): it is planned, reviewed by the admin, then applied all at once. There are no admin screens for now (B-017).*

- FR-2.1: The admin can create groups. A group's name is set at creation.
- FR-2.2: The admin can **manually add** members to a group by name. An added member shows as **pending** ("Not joined yet") until someone opens the group with that name and sets its PIN. *(Test/beta only, G42: the admin may add people already joined with no PIN; never on prod, FR-1.12.)* After that, the PIN is required to take over that name. On the Join screen, the dropdown "Have you already been added?" lists **everyone in the group**: people who have signed in before, and pending people. Choosing a pending name leads to creating its PIN. *(Round 1 listed only pending people; round 3 changed this, G33.)*
- FR-2.3: The admin can **delete** members from a group. The member's items are deleted, and any claims they made are released, so those items become available again.
- FR-2.4: The admin can approve or decline "Create new group" requests from a queue.
- FR-2.5: The admin can also be an ordinary member of a group, with their own list and claims.
- FR-2.6: The admin can reset a member's PIN, for example if they've forgotten it.
- FR-2.8: **Archive lists.** The admin can archive every list in a group at once, and **restore** an archive. See FR-7.3 and FR-7.4.
- FR-2.9: **Groups and PINs persist indefinitely in v1.** Lifecycle rules are in the backlog (B-010).
- FR-2.7: v1 has a single global admin. Per-group admins are in the backlog (B-001).
- Not in v1: rotating a group code, renaming a group, deleting a group from the UI. These are in `BACKLOG.md`.

### FR-3: My list
- FR-3.1: Each member has **one ongoing list per group**, with no occasions or events. A member can add gift items to their own list. Each item has a name and can include a link to a product (G51).
- FR-3.1a: **Item mode.** When adding an item (e.g. "Camera"), the owner chooses:
  - **Exact product**: "Get me this specific product." Allows **up to one** product link.
  - **Giver's choice**: "Pick one you like. Here are some examples." Allows **up to 5** reference links.
  - **Fields (TPM, 2026-12-02, G51):** **"What is it?"** (required) is the item's name everywhere; the **link** is **optional** and is shown on every view of the item, clickable for others; **"Describe it"** is one optional box (up to 500 characters) that replaces the separate description and notes.
- FR-3.1b: **Auto-fill.** When a link is added, the app fills in as many product details as it can, such as product name, price, size, colour and image. The owner can edit them. If auto-fill fails, the owner can still save the item and enter details by hand. *Scope is set by the PR-002 spike, and the field list is tracked in `GLOSSARY.md`.*
- FR-3.2: For each item, the owner chooses its visibility: **everyone in the group**, or **only specific members**. Members an item is hidden from see **nothing** of it, not even a placeholder.
- FR-3.3: A member can edit and delete their own items.
- FR-3.5: **Stars.** A member can star any number of their items to mark them as most important. Other members see the star. **Order (G52):** starred items first, then newest first, on My list and for each person on Everyone.
- FR-3.4: **The owner never sees claim information about their own items:** not whether an item is claimed, nor who claimed it. *(Confirmed by TPM.)*
- FR-3.6: **Picture on every item (review P1-1).** Each item shows a picture: from the link (auto-fill, FR-3.1b, PR-002), otherwise a placeholder. *(Owner photos, PR-010, are after v1: B-019.)*

### FR-4: Group dashboard
- FR-4.1: One dashboard shows every other member's visible items, grouped by member.
- FR-4.2: The UI is simple.
- FR-4.3: **Freshness (TPM, 2026-12-02, G50; was "about every 30 seconds").** Lists are never pre-filled: every list starts empty and the three tabs (Everyone, My list, My claims) show only what people have actually added and chosen.
  - **Your own changes** (save, edit, star, remove, "I'll get this", Bought) show on your screen **instantly** and are saved on the server.
  - **Switching tabs**, or coming back to the app, fetches the latest **straight away**.
  - While a tab is open, it checks for **other people's changes every 5 seconds** (a tiny "anything changed?" request, only while the tab is visible) and reloads only if something changed.
  - Truly instant updates from others (a live connection) stay in the backlog (B-005) unless 5 seconds proves too slow.
- FR-4.4: **Item details (review P1-2, P2-1).** Tapping an item, on the dashboard (Everyone) **or** in My claims, opens a centred pop-up with the owner's entry: picture, whose list, the item type and what it means, description, notes, each link with its site name, and the claim action.
- FR-4.5: **Layout (review P2-5, P2-6).** Each person's section has a prominent name and can be collapsed to hide its items while keeping the name (and, in My claims, the count) visible. Each item is its own clearly separated block with a prominent name and its actions in a separate strip.

### FR-5: Claiming
- FR-5.1: A member can claim an available item on another member's list, to buy or reserve it.
- FR-5.2: A claimed item appears **greyed out** to other viewers (never to its owner), along with the name of the member who claimed it.
- FR-5.3: A claimed item is added to the claimer's **"Claimed" list** ("My claims"), sorted by recipient name. **My claims has a section for every joined person** in the group, even with nothing claimed yet ("Nothing yet."), showing a count by the name ("2 items · 1 bought") (review P1-6, P2-2). Within each person, items **still to buy come first** and **bought items are grouped below** under "Bought (n)"; marking an item bought moves it down, with a short gliding animation (P3-3, P3-6; instant when the device asks for reduced motion).
- FR-5.4: A claimer can **unclaim** an item ("I'm not getting this"), which makes it available again. If it's marked as purchased, or it's an off-list gift, they're asked first: **"Are you sure?"** with **"Yes, remove from my claimed list for [Name]"** and **"No, keep as claimed for [Name]"** (review P1-8, P2-4).
- FR-5.5: A claimer can mark a claimed item as **purchased**. Only the claimer can see this flag. Other members see only "Claimed by <name>", and the recipient sees nothing.
- FR-5.6: One claim per item in v1. Partial claims for items with a quantity are being tested separately as **PR-001**.
- FR-5.7: If the owner **edits** a claimed item, the claim stays and the claimer sees an **updated** flag. If the owner **deletes** a claimed item, see FR-7.
- FR-5.9: **Off-list gifts (G48, PR-008).** In My claims, each person's section ends with **"Add secret item for [Name] (only visible to you)" (was "Add something not on [Name's] list" until round P5)**: title, optional link, notes. Such a gift is **visible only to the giver who added it**: the person it's for never sees it, and neither does anyone else (the server must never send it to them, NFR-5). It's marked "Secret item" ("Only you can see this item") (in My claims and on Everyone, for the giver), can be marked Bought like any claim, **never counts for fair share** (FR-6), and is **deleted** when the giver stops getting it, after "Are you sure?" (FR-5.4). It's removed if the giver or the person it's for is removed from the group.
- FR-5.8: **Only joined members take part.** Pending members, who were added by the admin but have never visited, have no list and can't be chosen as recipients. They also can't be picked in an item's "only specific members" visibility, and they don't count towards fair share.

### FR-6: Fair-share alerts
The goal is to stop one member from claiming most of a person's list and leaving nothing for everyone else.

> **Status: ships in v1 as initial logic, to be refined.** We'll test it as scenario **PR-003** in the test environment and tune it there. The threshold settings are configurable rather than hard-coded, so we can adjust the logic without a schema change.

- FR-6.1: **Waiting givers.** For a recipient R, these are the members of R's group who could give to R but haven't claimed anything for R yet. That excludes R and the current claimer. Only **joined** members count. A pending member who has never visited is neither a giver nor a recipient (see FR-5.8).
- FR-6.2: **Available items.** These are R's items that are unclaimed, not deleted and not archived.
- FR-6.3: **Threshold (TPM, 2026-12-02, G45; replaces the rule below).** A claim **breaches fair share** if, once it's made, the recipient has **at least 5** items on their list (current, not removed, not off-list gifts) **and** the claimer would have **at least 3** of them **and at least 60%** of them. *Examples: 3 of 5 breaches; 2 of 5 doesn't; 6 of 10 breaches, 5 of 10 doesn't; any number of 4 or fewer items never breaches.* The three numbers (5, 3, 60%) are settings, not hard-coded, so PR-003 can tune them. FR-6.1 (waiting givers) and FR-6.2 no longer decide anything.
- *Superseded (kept for the record):* FR-6.3 v1.0 — **Floating threshold.** A claim **breaches fair share** if, once it's made, either of these is true:
  - **(a)** the number of available items is less than the number of waiting givers, multiplied by a buffer (default **1.0**, a setting the admin can change); or
  - **(b)** any waiting giver would have **no** available items they're allowed to see, because of item visibility.

  The threshold floats: it's recalculated from the current list size, group size and claims every time it's checked. *Example: Sam has 6 items and 4 other members. Alex has claimed 2 and the other 3 haven't claimed anything. If Alex claims a 3rd item, 3 items are left for 3 waiting givers, which is fine. If Alex claims a 4th, 2 items are left for 3 givers, which breaches fair share and triggers the alert.*
- FR-6.4: **Alert on claim.** Before a claim that breaches fair share goes through, the claimer sees a warning, for example: *"You'd be getting 4 of Sam's 6 items. Consider leaving some for others."* The claimer can **Claim anyway** or **Cancel**. This is a warning, not a block. The check runs on **every** claim, so each further claim that still breaches fair share shows the warning again. Choosing "Claim anyway" doesn't silence later warnings.
- FR-6.5: **Ongoing nudge.** While the claimer's existing claims meet the threshold, their Claimed list shows **one line** at the end of that recipient's section ("Leave some for others · You have 3 of 5 items."); each item already has its own release button. The condition can start holding later, for example when a new member joins, the owner deletes items, or someone else claims.
- FR-6.6: The surprise rule still applies. The recipient never sees fair-share information.

### FR-7: Deleting, archiving and restoring items
*"The list is the list."* Members never delete their whole list. They manage individual items.

- FR-7.1: **Soft delete.** When the owner deletes an item:
  - For the owner, it moves to a **Removed** section at the bottom of their list, greyed out, where it **stays until the owner restores it or deletes it forever** — there's no time limit and nothing is deleted automatically. *(G55, TPM 2026-12-02: no automatic deletion; was "90 days".)* The owner can **Restore** it to the active list at any time, or **Delete it forever**.
  - For other members, it shows greyed out and flagged **"Deleted by owner"**, and can't be claimed.
  - An existing claim **stays** and is flagged **"Deleted by owner"** on the claimer's Claimed list. If the owner restores the item, the claim is still there, and the owner still can't see it.
- FR-7.2: **Permanent delete** happens only when the owner chooses it ("Delete forever", after "Are you sure?"). *(G55, TPM 2026-12-02: no automatic deletion; was "90 days".)* Old data is cleared when a **group expires**, a later feature (backlog B-010). *Logic:*
  - The item disappears from the owner's list and from every other member's dashboard.
  - **No claim:** the item, its links and its visibility settings are removed completely.
  - **Has a claim:** the claimer keeps a read-only **tombstone** on their Claimed list, made of the item title and recipient, marked *"No longer on Sam's list"*. They may already have bought it. The claimer can **Dismiss** it. All other item data, including links, is removed.
  - It can't be undone.
- FR-7.3: **Archive.** When the admin archives a group's lists, every current item in every list in that group, deleted ones included, moves to an **Archived** section. Each archive is recorded as an **archive batch**: its date, who ran it, and each item's state beforehand (active or removed).
  - Members see these items labelled **"Archived"**. They're read-only and can't be claimed.
  - Lists stay in place and members keep adding new items as usual.
  - Claims on archived items are frozen, and they appear under "Archived" on the claimer's Claimed list.
  - An owner can **Re-add** an archived item to their active list as a fresh, unclaimed copy.
- FR-7.4: **Restore archive.** The admin can restore an archive batch for a group. Every item in the batch goes back to its state before archiving: active items to the active list, removed items back to Removed, and claims reattached. When there are several batches, the admin chooses one by date.
  - *Edge case, to test:* If the owner already re-added a copy, restoring creates a duplicate. In v1 both are kept, and the owner can delete one.
- *Auto-archive is not in v1. It's in the backlog (B-011) and will be applied retroactively later.*
- FR-7.5: How long claimed items, tombstones and archived items are kept is decided later (B-009).

## 4a. Candidate features from dev review (Q32 decided 2026-12-02, G48)
**In v1:** PR-008 off-list gifts → **FR-5.9**. **After v1:** PR-009 purchase details (backlog B-018) and PR-010 item photos (B-019). They stay visible in the dev preview, marked "after v1", until the real screens replace the preview.

| ID | Feature | Rules shown in the preview |
|---|---|---|
| PR-008 → **v1, FR-5.9** | **Off-list gifts** (P1-3, P2-2): "Add secret item for [Name] (only visible to you)" (was "Add something not on [Name's] list" until round P5), the last action in each person's section of My claims | Only the giver ever sees it (marked "Secret item" ("Only you can see this item")); it behaves like a claim (Bought, details); stopping it deletes it, after "Are you sure?"; it never counts for fair share. |
| PR-009 → **after v1, B-018** | **Purchase details** (P1-4, P2-9): after Bought, "Add details": link, store, order or confirmation number, amount spent | Only the claimer sees them, like Bought (FR-5.5); the boxes start empty with example text; amounts in the group's currency. |
| PR-010 → **after v1, B-019** | **Item photos** (P2-8, P3-1): "Add a photo" from the camera, photo library or computer, on items **and on off-list gifts** | Shown instead of the link picture (FR-3.6); change or remove; follows the item's visibility. The real build needs file storage (Cloudflare R2, a new access request). |

## 5. Non-functional requirements

- NFR-1: Works on mobile and desktop browsers (responsive layout).
- NFR-2: Two members can't claim the same item at once: the claim operation must be atomic.
- NFR-3: Group codes are hard to guess. The app rate-limits attempts to join with a code.
- NFR-4: **PIN security.** PINs are exactly 4 digits, stored only as salted hashes, never in plain text. After 5 wrong attempts, recovery for that member locks for 15 minutes. Hints are stored as plain text and must not contain the PIN. An admin PIN reset clears the hint. *(Stronger protection for 4-digit PINs is open as G30.)*
- NFR-5: **Server-side enforcement.** Claim data is never sent to an item's owner, and restricted items are never sent to members they're hidden from. Hiding them in the UI is not enough.
- NFR-6: The app stores as little personal data as possible: display names, item details and links only. No email addresses, phone numbers or passwords.
- NFR-7: Admin actions are protected by a secret credential that is separate from member PINs: in v1, the **admin key** (ADR-17). Without it configured, admin endpoints are switched off. *(Was: "The admin area is protected by a secret credential that is separate from member PINs.")*
- NFR-9: The fair-share check runs on the server at the time of each claim and is **advisory**. In rare cases, near-simultaneous claims for the same recipient may skip or misfire a warning, and the Claimed-list nudge catches it afterwards. **The claim itself is always atomic**: two members can never claim the same item. An exact version is in the backlog (B-012) and is tested in PR-003.
- NFR-10: *(Changed by G55, 2026-12-02.)* **No item is ever deleted automatically.** Items persist until their owner deletes them forever; clearing a group's data when the group expires is a later feature (B-010). The nightly job only clears old rate-limit counters (idempotent).
- NFR-11: Archive and restore each run as a single transaction, so a group is never left half-archived.
- NFR-8: Separate dev/test and prod environments. Nothing is deployed to prod without TPM sign-off.

## 6. Out of scope for v1

- User accounts, passwords, email or social login for members
- Groups created by members themselves (members can only request one)
- Rotating group codes, renaming groups, deleting groups from the UI
- Email or push notifications
- Group gifts where several members split one item (but see PR-001 for partial claims)
- Payment or purchase integration with retailers
- Native mobile apps

## 7. Key technical implication

"No back-end user management" does **not** mean "no back end". Lists and claims must be shared across many people's devices, so the app needs a **server-side datastore**. What we drop is accounts. Each member's identity is an anonymous token stored in their browser, with a PIN as the recovery key.

## 8. Open questions

### Resolved

| # | Question | Decision |
|---|---|---|
| Q1 | Can the owner see claims on their own items? | **No.** All claim information is hidden from the owner. |
| Q2 | How does a member recover their identity? | **The member creates a PIN when they join.** They only need it on a new device or after clearing cookies. |
| Q4 | What can the admin do? | **Add members, delete members, and be a member themselves.** |
| Q5 | Who can create groups? | **Only the admin (TPM).** Visitors can submit a "Create new group" request for the admin to handle. |
| Q20 | How does a member added by the admin set their PIN? | **On their first visit.** They show as "pending" until then. |
| Q21 | What happens to a deleted member's data? | **Their items are deleted, and their claims are released.** |
| Q19 | How does a group requester get access, with no email? | **In-app approval flow plus invite links** (FR-1.2). |
| Q3 | Is a hosted server and database acceptable? | **Yes.** |
| Q6 | Can one browser belong to several groups? | **Yes.** The member sees all their groups and can switch between them. |
| Q7 | Occasion-based lists or one ongoing list? | **One ongoing list** per member per group. |
| Q8 | Item fields? | **Exact product and Giver's choice modes, multiple links, auto-fill.** The auto-fill spike is PR-002, and fields are tracked in `GLOSSARY.md`. |
| Q9 | Partial claims? | **To be tested separately as PR-001.** One claim per item in the meantime. |
| Q10 | Unclaim and purchased? | **Claim, unclaim and mark as purchased.** |
| Q11 | Owner edits or deletes a claimed item? | **The claim stays, and the claimer sees the change flagged.** Deletion is covered in FR-7. |
| Q12 | Duplicate display names? | **Must be unique within a group.** |
| Q14 | Dashboard freshness? | **Updated 2026-12-02 (G50):** own changes instantly; latest on every tab switch; others' changes within 5 seconds. *(Was: about every 30 seconds.)* Claims are conflict-safe. |
| Q13 | What do members an item is hidden from see? | **Nothing.** The item is fully hidden. |
| Q22 | Per-group admins? | **Moved to the backlog (B-001).** v1 has a single global admin. |
| Q23 | PIN format? | **4 to 6 digits. 5 wrong attempts locks recovery for 15 minutes. The admin can reset a PIN.** |
| Q24 | Who sees the purchased flag? | **Only the claimer.** |
| Q15 | Can members suggest gifts for others? | **Moved to the backlog (B-008).** |
| Q16 | Expected scale? | **Small: fewer than 100 groups, fewer than 50 members each.** |
| Q18 | How long is data kept? | **Groups and PINs persist.** The admin can archive lists, and lists auto-archive after 12 months. Cleanup rules are in the backlog (B-009, B-010). |
| Q27 | Delete or archive? | **Soft delete (kept until restored or deleted forever by the owner; no 90-day limit since G55), then permanent delete with a tombstone for claimers. Archive is a separate action** (FR-7). Agreed by TPM. |
| Q28 | Do pending members count? | **No.** Only joined members can be recipients, givers or visibility targets (FR-5.8). |
| Q29 | Fair-share alert: warning or block? | **Warning, on every claim that breaches fair share.** The logic will be tuned in test (PR-003). |
| Q30 | Can owners re-add archived items? | **Yes**, to their active list as a fresh copy. |
| Q32 | Do off-list gifts, purchase details and item photos join v1? | **Off-list gifts yes (FR-5.9); purchase details and photos after v1** (B-018, B-019). TPM, 2026-12-02 (G48). |
| Q31 | When does the auto-archive clock start? | **Not in v1.** Moved to the backlog (B-011) and to be applied retroactively later. |
| Q26 | Item priority? | **Stars.** A member can star as many items as they want. |
| Q25 | What does "PR" mean? | **Both.** Each candidate feature gets a PR-nnn ID in `PR_TRACKER.md` and is delivered as its own GitHub pull request, linked from the tracker. The engineer opens a pull request only when the TPM asks. |

### Remaining open items

| # | Question | Engineer's assumption, pending TPM confirmation |
|---|---|---|
| Q17 | Stack, hosting, budget, domain, timeline? | **Resolved except the timeline:** Cloudflare Workers + D1 (ARCHITECTURE v1.1); Free plan for dev now, Workers Paid ($5/month) before prod (ADR-02); `workers.dev` address, no custom domain for now (ADR-10). **Timeline: still open (TPM).** |


## 9. Success criteria for v1

1. The admin can create a group and share the code in under a minute.
2. A new member can join and add their first item in under two minutes, with no account.
3. A member can recover their identity on a second device using their name and PIN.
4. No two members can claim the same item, including under simultaneous clicks.
5. A list's owner never receives claim information about their own items. This is verified at the API level.
6. Restricted items are never sent to members they're hidden from. This is verified at the API level.
7. A claim that breaches fair share always shows the warning, including in tests with mixed item visibility.
8. Removed items can be restored at any time and are deleted only when their owner deletes them forever (G55), with tombstones kept for claimers.
9. Archiving and then restoring a group returns every item and claim to exactly its state before archiving.
10. Everything passes in dev/test, then gets TPM review, before any prod deploy.

## 10. Next steps (current, 2026-12-02)

1. **TPM re-checks** review round P2 on dev (comments marked "Please re-check") and leaves any further comments.
2. ~~TPM decides the candidate features (Q32)~~ **Done:** off-list gifts in v1; purchase details and photos after v1. **Still open:** the timeline (Q17).
3. **Section 2, My list, built for real:** final maps and wording from the reviewed preview → TPM approval → items API and screens with tests → prototype scenarios → dev. Then Section 3 (Giving: Everyone, claims, fair share) and Section 4 (delete, archive, restore; admin `group.archive` / `group.restore`).
4. **Before prod:** the release gate in TEST_PLAN §2.17, including REL-07 (data checkpoint), REL-08 (no open comments), REL-09 (test/beta workarounds resolved) and REL-10 (the prod joining rule, FR-1.12).

*Earlier next steps (approve the brief, draft architecture, schema and ADRs, no code before approval) are done.*
