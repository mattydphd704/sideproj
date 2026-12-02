# PR Tracker

Candidate features that are built and tested as their own scenario, with a test suite around them, before they're accepted into v1 scope. Each PR-nnn is delivered as its own GitHub pull request, which is linked in the table below. The engineer opens a pull request only when the TPM asks.

| | |
|---|---|
| **Last updated** | 2026-12-02 |

**Status values:** `proposed` → `scoped` → `in-dev` → `in-test` → `accepted` / `rejected` / `deferred` (after v1, kept in the backlog)

| ID | Title | Status | Source | Branch / GitHub PR | Decision |
|---|---|---|---|---|---|
| PR-001 | Partial claims on items with a quantity | proposed | Brief Q9 | — | — |
| PR-002 | Auto-fill product details from links | proposed | Brief Q8 | — | — |
| PR-003 | Fair-share alert tuning | proposed | Brief FR-6 | — | Ships in v1 with initial logic; tune in test |
| PR-004 | Personal PINs instead of the beta's shared default PIN | proposed | TPM, 2026-12-01 (beta workaround W1, G41) | — | Must be resolved before prod (REL-09) |
| PR-005 | Testing as other people without using their real names | proposed | TPM, 2026-12-01 (test workaround W2, G41) | — | Resolve before prod (REL-09) |
| PR-006 | Switch person or sign out on a shared browser | proposed | TPM, 2026-12-01 (test workaround W3, G41) | — | Resolve before prod (REL-09) |
| PR-008 | Off-list gifts: track something for a person that isn't on their list, visible only to you | **accepted** | TPM comment P1-3, 2026-12-01 | — | **In v1 as FR-5.9** (TPM, 2026-12-02, G48); built with Section 3 |
| PR-009 | Purchase details after Bought: link, store, order number, amount | **deferred** | TPM comment P1-4, 2026-12-01 | — | After v1 (TPM, 2026-12-02, G48); backlog B-018 |
| PR-010 | Item photos: the owner adds a photo from their camera, photos or computer | **deferred** | TPM comment P2-8, 2026-12-02 | — | After v1 (TPM, 2026-12-02, G48); backlog B-019; needs R2 (AR-10) when picked up |
| PR-007 | Adding people already joined (no PIN) instead of letting them join | proposed | TPM, 2026-12-01 (test/beta workaround W4, G42) | — | **Refused on prod by the server (G47, ADM-21)**; decide before prod whether organisers keep it on dev (REL-09) |

---

## PR-001: Partial claims

**Idea.** An item can have a quantity greater than 1, such as "3 books from a series". Several members can each claim part of it until it's fully claimed.

**Baseline v1 behaviour, while this is being tested:** One claim per item.

**Scenarios to test:**
1. An item with quantity 3. Member A claims 1 and member B claims 2. The item shows as fully claimed, and both claimers appear to other members.
2. Two members try to claim the last unit at the same moment. Exactly one succeeds.
3. A claimer releases their units. The remaining quantity becomes available again.
4. The owner lowers the quantity below the number already claimed. What happens? *(Decision needed.)*
5. Surprise rule: the owner sees nothing about the partial claims.

**Open:** How is the UI shown on mobile? Does the Claimed list show per-unit claims?

---

## PR-002: Auto-fill product details from links

**Idea.** When a member pastes a product link, the app fills in the product name, price, image, size, colour and so on, and the member edits the result.

**Why it's a spike:** Retailers vary widely. Some block automated requests, and some only expose structured data such as Open Graph or schema.org metadata. We need to know which product categories and retailers give useful data before we commit to a design.

**Needs access (not yet requested):** The server will need outbound HTTP to arbitrary retailer sites. A third-party product-data API might also be an option. I'll make a formal access request at the architecture stage.

**Scenarios to test:**
1. A sample of links across categories (electronics, clothing, books, toys, home) and major retailers. Record which fields were extracted.
2. A link that fails or is blocked. The member can still save the item and fill in the details by hand.
3. Slow responses. Saving the item must never wait on auto-fill.
4. Security: guard against server-side request forgery (SSRF), for example by blocking internal IP addresses, and enforce limits on response size and time.

**Output:** Updated "Item fields" table in `GLOSSARY.md`.

---

## PR-003: Fair-share alert tuning

**Idea.** FR-6 ships in v1 with initial logic. We test it in the test environment and tune the threshold and the wording of the alert.

**Baseline v1 behaviour (since G45, TPM 2026-12-02):** a warning appears on every claim that breaches fair share: the recipient has at least 5 items and the claimer would have at least 3 and at least 60% of them. *(Earlier baseline: available items < waiting givers × buffer, or a waiting giver with nothing visible.)* To decide here: whether the per-group buffer setting is repurposed (for example as the share) or removed.

**Scenarios to test:**
1. Small group (3 members), short list (2 items).
2. Large group (15 members), long list (40 items).
3. Mixed visibility: one waiting giver can only see 1 item, and it's claimed.
4. A new member joins after claims were made. The nudge appears for existing over-claimers.
5. The owner deletes items, which pushes a claimer over the threshold.
6. Rapid repeated claims: the warning appears every time.
7. Different threshold settings (minimum items 4–6, share 50–75%).
8. **Near-simultaneous claims:** two members claim different items for the same recipient at the same instant. Record how often a warning is skipped or misfires (NFR-9). If it matters, promote B-012.

**Output:** The tuned threshold rule and default settings, written back into brief FR-6.

---

## PR-004: Personal PINs instead of a shared default PIN *(workaround W1)*

**Workaround in use (G41, TEST_PLAN §2.18):** for beta, everyone in the group gets the invite link from the TPM, chooses their name, and enters the **default PIN** the TPM gives them. Nothing new was built for this; it uses the existing "added by the organiser" and PIN-reset flows.

**Why it's a workaround:** a PIN that everyone knows protects nobody. Anyone in the group can sign in as anyone who hasn't changed it, then see what that person sees (including items hidden from themselves) and claim or unclaim in their name. There's also no way to change your PIN in the app today.

**To resolve:**
1. **Change my PIN** inside the group (current PIN → new PIN twice; hint optional).
2. When someone signs in with a starting PIN, ask them to choose their own straight away (can be skipped once in beta, required for prod).
3. Optionally, an admin operation to set a starting PIN for a person, so the TPM doesn't have to sign in as them (see PR-005).
4. Report in the admin `group` view who is still on the starting PIN.

**Scenarios to test:** change PIN (right and wrong current PIN, lockout still applies); prompted change after a starting PIN; nobody can still sign in with the old default after changing; the surprise rule is unaffected.

## PR-005: Testing as other people without using their real names *(workaround W2)*

**Workaround in use (G41):** during test, the TPM checks what other people see (item visibility, claims, fair share) by signing in **as family members' real names** in separate private windows, using the default PIN. Before beta, the TPM undoes anything done in their names and resets their PINs (BETA-01 to BETA-04).

**Why it's a workaround:** test activity happens under real people's names and has to be cleaned up by hand. Nothing in the app can undo test claims or items in bulk.

**To resolve (choose at scoping):**
- **Test personas:** clearly marked test-only members ("Test: Mum") the TPM can use freely, hidden from everyone else and removed in one step before beta; or
- **"View as" preview for the organiser:** see a group exactly as one member would, read-only, without signing in as them.
- Plus admin operations to clean up test activity (release claims, remove test items) through the protocol, with a plan to review.

## PR-006: Switch person or sign out on a shared browser *(workaround W3)*

**Workaround in use (G41):** a browser holds one person per group. Signing in as someone else in the same group replaces who that browser is, so the TPM uses a **separate private window or browser profile for each person** played in test.

**Why it's a workaround:** there's no Sign out and no "switch person", so a shared family tablet or a tester juggling roles has no clean way to change who's signed in, and test sign-ins stay signed in until a PIN reset revokes them.

**To resolve:** **Sign out of this group** (revokes this browser's token) and a **"Not you? Switch person"** link that signs out and opens the Join screen. Decide whether one browser may hold several people in the same group (probably not).

## PR-007: Adding people already joined, with no PIN *(workaround W4)*

**Workaround in use (G42):** the admin adds test and beta people with `member.add` `"as": "joined"`. They're joined straight away, so the TPM can choose them for "only these people" items and they count for fair share, before they ever visit. The first PIN entered for each name becomes theirs, through the PIN-reset sign-in path. The bypass is recorded as `joined_via = admin`, so these members can always be found.

**Why it's a workaround:**
- Until each person signs in, **whoever first picks the name and enters a PIN takes it over**.
- On first sign-in they see the PIN-reset message (C-REC-11: "Your PIN was reset…"), which isn't quite true for someone who never had a PIN.
- The Join screen's "Already here" line (C-JOIN-03) lists them although they've never been there.
- FR-5.8's rule (only people who have visited take part) is relaxed for them.

**To resolve (choose at scoping):** keep the option for organisers with accurate wording (a first-sign-in message, "Added by the organiser" instead of "Already here"), or remove it once real invitations and PR-004's personal PINs are in place, and convert any remaining `joined_via = admin` members who never signed in back to "not joined yet".

## PR-008: Off-list gifts *(TPM comment P1-3)*

**Idea.** In My claims, every person's section ends with **Add something not on [Name's] list** (moved from Everyone in review round P2). A giver records a gift idea or purchase for that person that isn't on their list: title, optional link, notes. **Only the giver sees it**: on that person's card (marked "Not on their list") and in My claims, where it has Bought and purchase details like any claim. The person it's for never sees it, and neither does anyone else.

**Relation to backlog B-008 (group ideas):** B-008 is ideas shared with the other givers and claimable by them; this is private to one giver. Both can exist.

**Rules to confirm:** it never counts for fair share (it isn't on the list); stopping it deletes it; when the real build comes, the server must never send it to anyone but its creator (NFR-5), and removing the creator removes it.

**Scenarios to test:** add one; only the creator sees it (owner and other givers don't, checked at the API); Bought and details work; stopping deletes it after confirming; fair share unaffected.

## PR-009: Purchase details after Bought *(TPM comment P1-4)*

**Idea.** When a claim is marked **Bought**, the giver can **Add details**: a link to what they bought, where they bought it, an order or confirmation number, and the amount spent (in the group's currency). A summary shows under the item. **Only the claimer sees it**, like the Bought flag (FR-5.5); the recipient and other givers never do.

**Rules to confirm:** amounts are stored like prices (whole number of the smallest unit plus currency, G16); details stay with the claim when an item is changed, removed or archived, and go with it when the claim is released (after the confirmation, P1-8); possibly a per-person total spent later.

**Scenarios to test:** add and edit details; amount checks; only the claimer receives them (API); releasing asks first and removes them.

## PR-010: Item photos *(TPM comment P2-8)*

**Idea.** When adding or editing an item, the owner can **Add a photo** from their camera, photo library or computer. The same control is on **off-list gifts** (P3-1), for the giver. The photo is shown on the item and in its pop-up, instead of the picture auto-fill would take from the link (PR-002).

**Preview (now):** the photo is shrunk to at most 480 px as a JPEG and kept in the browser only.

**To build for real (decisions needed):**
- **Storage:** photos can't live in D1. The natural fit is **Cloudflare R2** (object storage), which needs a new architecture decision and an **access request** (R2 on the account, Workers Paid plan or Free tier limits checked).
- **Limits:** maximum file size (e.g. 5 MB before shrinking), types (JPEG, PNG, HEIC from iPhones, WebP), one photo per item to start.
- **Privacy:** photos follow the item's visibility (only people who can see the item get its photo, NFR-5); strip location and camera data (EXIF) before storing; deleted with the item (FR-7.2) and archived with it.
- **Cost:** within R2's free allowance at v1 scale (to verify).

**Scenarios to test:** add, change and remove a photo; a non-picture refused; a large photo shrunk; a hidden item's photo never reaches people it's hidden from (API); location data removed.


> **2026-12-02:** PIN recovery hardening is tracked as **B-027 (top priority security, after the MVP)**; it supersedes the recovery part of PR-004.
