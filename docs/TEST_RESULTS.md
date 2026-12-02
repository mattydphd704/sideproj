# Test Results

Generated automatically by `npm run verify` (`scripts/verify.mjs`). **Don't edit by hand.** What each test means is described in [TEST_PLAN.md](TEST_PLAN.md).

## Latest run

| | |
|---|---|
| **Result** | ✅ **PASS**: stable baseline |
| **When** | 2026-12-02 04:59 UTC |
| **Code version** | `09d51c8` (plus uncommitted changes) |
| **Environment** | Node v22.23.5, local (this container), no Cloudflare account used |
| **Environment checks** | 11 of 11 passed |
| **Automated tests** | 198 of 198 passed |

### Environment checks
| ID | Check | Result | Detail |
|---|---|---|---|
| ENV-01 | Clean install from lockfile (npm ci) | ✅ | 199 packages installed |
| ENV-02 | Security audit (npm audit) | ✅ | 0 vulnerabilities |
| ENV-03 | Type check (src, tests, scripts) | ✅ | no type errors |
| ENV-04 | Production build | ✅ | web app + Worker built |
| ENV-05 | Migrations apply to an empty database | ✅ | 25 SQL statements applied |
| ENV-06 | Automated test suite (Vitest) | ✅ | 123/123 tests passed |
| ENV-07 | API health check reaches the database | ✅ | {"ok":true,"env":"local"} |
| ENV-08 | Invite path /j/<code> serves the app (FR-1.10) | ✅ | HTTP 200 |
| ENV-09 | Unknown API path returns a JSON 404 | ✅ | HTTP 404 {"error":"not_found","message":"Not found."} |
| ENV-10 | End-to-end browser tests (Playwright) | ✅ | 42/42 browser tests passed |
| ENV-11 | Prototype builds and every scenario walks as described | ✅ | 33/33 scenario walkthroughs passed |

### Automated tests
| ID | Test | Area | Result | Time |
|---|---|---|---|---|
| ADM-01 | admin endpoints need the right key, and are switched off when no key is configured | test/api/admin.test.ts | ✅ | 123 ms |
| ADM-02 | repeated wrong keys from one network are rate-limited | test/api/admin.test.ts | ✅ | 232 ms |
| ADM-03 | group.create makes a group with a code in the right format and an invite link | test/api/admin.test.ts | ✅ | 157 ms |
| ADM-04 | member.add adds people as not joined yet; duplicate names are refused at plan time | test/api/admin.test.ts | ✅ | 413 ms |
| ADM-05 | member.remove deletes their items, releases their claims, leaves notes for claimers and signs them out | test/api/admin.test.ts | ✅ | 584 ms |
| ADM-06 | member.resetPin signs them out, clears the hint and lifts a lock; not for people who haven't joined | test/api/admin.test.ts | ✅ | 270 ms |
| ADM-07 | request.approve and request.decline; the expect guard stops acting on the wrong request | test/api/admin.test.ts | ✅ | 321 ms |
| ADM-09 | group.setFairShare changes the buffer within 0.5 to 3 | test/api/admin.test.ts | ✅ | 228 ms |
| ADM-10 | planning writes nothing except the stored plan | test/api/admin.test.ts | ✅ | 291 ms |
| ADM-11 | apply is all or nothing: if the state changed after the checks, the whole batch rolls back | test/api/admin.test.ts | ✅ | 344 ms |
| ADM-12 | a plan is refused if anything changed since it was reviewed | test/api/admin.test.ts | ✅ | 382 ms |
| ADM-13 | the same change set is applied only once; repeating apply returns the first result | test/api/admin.test.ts | ✅ | 261 ms |
| ADM-14 | the audit log records each change set, without codes, PINs, hints or the key | test/api/admin.test.ts | ✅ | 147 ms |
| ADM-15 | reading: requests, groups and one group's people with their states | test/api/admin.test.ts | ✅ | 104 ms |
| ADM-16 | change sets are checked strictly: version, IDs, unknown ops or fields, references and limits | test/api/admin.test.ts | ✅ | 158 ms |
| ADM-17 | plans expire after 24 hours | test/api/admin.test.ts | ✅ | 102 ms |
| ADM-18 | unexpected errors show a detail only to a verified admin, and never in prod | test/api/admin.test.ts | ✅ | 42 ms |
| ADM-19 | member.add as joined (1.1): joined with no PIN; the first PIN entered becomes theirs; 1.0 refuses it | test/api/admin.test.ts | ✅ | 392 ms |
| ADM-20 | joined_via records how each member became joined, and a later sign-in or PIN reset doesn't change it | test/api/admin.test.ts | ✅ | 726 ms |
| ADM-21 | prod joining rule (G47): adding people already joined is refused on prod; the normal add still works there | test/api/admin.test.ts | ✅ | 84 ms |
| REQ-01 | submitting a request stores it as pending and sets a request cookie | test/api/groupRequests.test.ts | ✅ | 44 ms |
| — | [REQ-01b] request fields are validated | test/api/groupRequests.test.ts | ✅ | 6 ms |
| REQ-07 | a hint given with a request carries over to the new member when approved | test/api/groupRequests.test.ts | ✅ | 67 ms |
| REQ-02 | while pending, the status check says pending | test/api/groupRequests.test.ts | ✅ | 34 ms |
| REQ-03 | approval creates the group with the requester as first member and moves the browser in | test/api/groupRequests.test.ts | ✅ | 196 ms |
| REQ-04 | a declined request reports declined and creates no group | test/api/groupRequests.test.ts | ✅ | 43 ms |
| REQ-05 | more than 5 requests from one network in an hour are blocked | test/api/groupRequests.test.ts | ✅ | 118 ms |
| REQ-06 | no request cookie → 404 no_request | test/api/groupRequests.test.ts | ✅ | 1 ms |
| ID-22 | after an admin PIN reset, recovery reports pinWasReset (G25) | test/api/groupRequests.test.ts | ✅ | 218 ms |
| CFG-01 | without a proper PIN pepper the API refuses to run (fails closed) | test/api/groupRequests.test.ts | ✅ | 8 ms |
| ID-01 | join with a valid code creates a joined member and sets a cookie | joining | ✅ | 99 ms |
| ID-02 | unknown and malformed codes give the same generic error | joining | ✅ | 62 ms |
| ID-03 | a display name already in use is rejected with a helpful message | joining | ✅ | 127 ms |
| ID-04 | picking a pending name on first visit sets the PIN and joins | joining | ✅ | 133 ms |
| ID-05 | the member cookie is HttpOnly, Secure, SameSite=Lax, one per group | joining | ✅ | 79 ms |
| ID-06 | only the token's hash is stored; the raw token is not in the database | joining | ✅ | 83 ms |
| ID-11 | PIN must be exactly 4 numbers (TPM UI review round 1) | joining | ✅ | 85 ms |
| ID-23 | optional PIN hint: saved, max 40 characters, can't contain the PIN (G29) | joining | ✅ | 162 ms |
| ID-24 | the hint endpoint returns a joined member's hint only; lookup never includes hints | joining | ✅ | 271 ms |
| ID-25 | an admin PIN reset also clears the hint | joining | ✅ | 105 ms |
| ID-12 | PINs are stored as salted HMACs with the pepper, never as plain text | joining | ✅ | 178 ms |
| ID-14 | codes work with or without the dash, in any case | joining | ✅ | 153 ms |
| ID-20 | a pending member has no session until they set a PIN | joining | ✅ | 77 ms |
| ID-21 | lookup shows the group name and member names (pending flagged), not removed members | joining | ✅ | 118 ms |
| ID-07 | correct PIN on a new browser issues a new token; the old device stays signed in | recovery | ✅ | 185 ms |
| ID-08 | a wrong PIN is rejected and counted | recovery | ✅ | 141 ms |
| ID-09 | 5 wrong PINs lock the name for 15 minutes, even against the correct PIN | recovery | ✅ | 400 ms |
| ID-10 | after the lock expires the correct PIN works and the count resets | recovery | ✅ | 159 ms |
| ID-18 | an admin PIN reset signs the member out everywhere; their next PIN becomes the new one | recovery | ✅ | 201 ms |
| ID-16 | one browser in several groups: /api/me lists them all | sessions | ✅ | 224 ms |
| ID-17 | a removed member's tokens stop working | sessions | ✅ | 90 ms |
| ID-19 | data-changing requests without the app header, or from another site, are blocked | sessions | ✅ | 18 ms |
| — | [ID-13a] 10 failed attempts from one IP in 15 minutes → further attempts blocked | rate limits and logging | ✅ | 411 ms |
| — | [ID-13b] more than 30 attempts on one code in an hour → blocked | rate limits and logging | ✅ | 1166 ms |
| — | [ID-13c] rate-limit keys don't store IP addresses or codes in plain text | rate limits and logging | ✅ | 7 ms |
| ID-15 | codes, PINs and tokens never appear in logs | rate limits and logging | ✅ | 125 ms |
| ID-26 | who's in a group: only its signed-in members see the names, the invite link and which one is them (G19) | test/api/identity.test.ts | ✅ | 164 ms |
| ITM-01 | [ITM-12] exact item: 0 or 1 link; links optional; bad addresses refused | My list: items | ✅ | 246 ms |
| ITM-02 | something like this: up to 5 links; a 6th is refused | My list: items | ✅ | 173 ms |
| ITM-03 | limits match the database: title 1–100, describe it up to 500, friendly field errors | My list: items | ✅ | 139 ms |
| ITM-04 | [ITM-05] editing updates the changed time; starring alone doesn't | My list: items | ✅ | 434 ms |
| ITM-06 | 'only these people' allows joined people other than the owner, at least one | My list: items | ✅ | 318 ms |
| ITM-07 | an item shared only with people who have left shows 'nobody else' to its owner | My list: items | ✅ | 226 ms |
| ITM-08 | only the owner can edit, remove or delete (others get 404, like a missing item) | My list: items | ✅ | 212 ms |
| ITM-09 | order: starred first, then newest, on My list and on Everyone (G52) | My list: items | ✅ | 304 ms |
| ITM-10 | [LIF-01] [LIF-02] remove → restore any time; delete forever only from Removed; claims kept | My list: items | ✅ | 572 ms |
| ITM-13 | [DSH-02] every change bumps the group version | My list: items | ✅ | 480 ms |
| ITM-04 | a stale edit gets 409 item_changed | My list: items | ✅ | 166 ms |
| VIS-01 | the owner never receives claim information, in any item state | What each viewer receives | ✅ | 548 ms |
| VIS-02 | [CLM-08] hidden items are never sent to others, not even a count; claiming one is 404 | What each viewer receives | ✅ | 491 ms |
| VIS-03 | Bought is sent only to the claimer | What each viewer receives | ✅ | 506 ms |
| VIS-04 | others see '[Name] is getting this' | What each viewer receives | ✅ | 383 ms |
| VIS-05 | Updated shows for the claimer after an edit, and clears with Got it | What each viewer receives | ✅ | 542 ms |
| VIS-06 | [VIS-07] [LIF-03] removed: others see 'Removed by'; deleted forever: only the claimer gets a note | What each viewer receives | ✅ | 664 ms |
| VIS-09 | who an item is shared with is sent only to its owner | What each viewer receives | ✅ | 215 ms |
| VIS-10 | no list response ever contains PIN hashes, salts or tokens | What each viewer receives | ✅ | 358 ms |
| DSH-01 | Everyone: one section per joined person except me, A–Z, even when empty | What each viewer receives | ✅ | 213 ms |
| DSH-03 | the version check is one statement and needs the group's cookie | What each viewer receives | ✅ | 74 ms |
| CLM-06 | [CLM-07] [CLM-10] claim → in My claims; can't claim your own; unclaim → available again | Claims | ✅ | 402 ms |
| CLM-09 | can't claim a removed item | Claims | ✅ | 175 ms |
| CLM-11 | mark bought, then unmark | Claims | ✅ | 406 ms |
| CLM-12 | My claims: a section for every joined person except me, A–Z | Claims | ✅ | 217 ms |
| CLM-13 | simultaneous claims: one succeeds, the others hear who was faster | Claims | ✅ | 594 ms |
| FS-01 | warning at 3 of 5, 4 of 6, 6 of 10; none at 2 of 5, 5 of 10, or on lists of 4 or fewer | Fair share (G45) | ✅ | 1665 ms |
| FS-02 | removed items and off-list gifts don't count | Fair share (G45) | ✅ | 551 ms |
| FS-03 | [FS-04] the warning comes on every claim over the line; 'Get it anyway' records the override | Fair share (G45) | ✅ | 407 ms |
| FS-06 | [FS-07] the reminder appears and clears; the owner never gets fair-share information | Fair share (G45) | ✅ | 708 ms |
| OFF-01 | returned only to the giver: never to the person it's for, never to others | Off-list gifts (FR-5.9) | ✅ | 469 ms |
| OFF-02 | stopping an off-list gift deletes it | Off-list gifts (FR-5.9) | ✅ | 161 ms |
| — | lists need the group's own cookie: other groups and strangers get 404 | Access | ✅ | 142 ms |
| — | changes need the CSRF header | Access | ✅ | 58 ms |
| REV-01 | the comment tool is off unless switched on, and never on prod | test/api/review.test.ts | ✅ | 9 ms |
| REV-02 | a comment is saved with what was tapped; the group code is removed from the address; the CSRF rule applies | test/api/review.test.ts | ✅ | 90 ms |
| REV-03 | My comments shows only mine; a signed-in member sees theirs from any browser, with their name | test/api/review.test.ts | ✅ | 317 ms |
| REV-04 | the engineer resolves through the admin protocol (1.1); the reviewer sees Re-check, then confirms | test/api/review.test.ts | ✅ | 268 ms |
| REV-05 | Still not right re-opens with the history kept; a plan made before the re-open is stale | test/api/review.test.ts | ✅ | 235 ms |
| REV-06 | only open comments of mine can be deleted | test/api/review.test.ts | ✅ | 210 ms |
| REV-07 | comments are rate-limited per network | test/api/review.test.ts | ✅ | 1748 ms |
| SCH-01 | are enforced (a member must belong to a real group) | foreign keys | ✅ | 13 ms |
| SCH-02 | group code must be exactly 8 characters (G2) | groups | ✅ | 12 ms |
| SCH-03 | group codes are unique | groups | ✅ | 17 ms |
| SCH-04 | group name max 60 characters (G1) | groups | ✅ | 18 ms |
| SCH-05 | display names are unique in a group, ignoring case (Q12) | members | ✅ | 27 ms |
| SCH-06 | the same name is fine in a different group | members | ✅ | 45 ms |
| SCH-07 | a removed member's name can be reused (G12 interim) | members | ✅ | 28 ms |
| SCH-08 | display name max 30 characters (G4) | members | ✅ | 24 ms |
| SCH-09 | title max 100 characters (G6) and must not be blank | items | ✅ | 47 ms |
| SCH-10 | deleted items must record when they were deleted | items | ✅ | 37 ms |
| SCH-11 | archived items must belong to an archive batch | items | ✅ | 36 ms |
| SCH-12 | mode and visibility only accept the glossary values | items | ✅ | 40 ms |
| SCH-13 | need a URL or a description | product links | ✅ | 48 ms |
| SCH-14 | at most 5 positions per item (G8) | product links | ✅ | 115 ms |
| SCH-15 | a price needs a currency, and is a whole non-negative number (G16) | product links | ✅ | 56 ms |
| SCH-16 | URLs must look like http(s) links | product links | ✅ | 40 ms |
| CLM-01 | a second live claim on the same item is rejected | claims (NFR-2: at most one live claim per item) | ✅ | 77 ms |
| CLM-02 | a frozen claim (archived item) also blocks a second claim | claims (NFR-2: at most one live claim per item) | ✅ | 68 ms |
| CLM-03 | after a claim is released, someone else can claim | claims (NFR-2: at most one live claim per item) | ✅ | 84 ms |
| CLM-04 | simultaneous claims: exactly one succeeds | claims (NFR-2: at most one live claim per item) | ✅ | 116 ms |
| CLM-05 | a released claim must record when it was released | claims (NFR-2: at most one live claim per item) | ✅ | 46 ms |
| SCH-17 | deleting an item removes its links, visibility rows and all claims | permanent delete (FR-7.2, G14) | ✅ | 133 ms |
| SCH-18 | members.joined_via: required when joined, empty when pending, never changed (migration 0005) | test/schema/constraints.test.ts | ✅ | 109 ms |
| SMK-01 | all 14 tables exist | test/schema/smoke.test.ts | ✅ | 8 ms |
| UI-13 | every C- ID in the interaction maps exists in copy.ts with the same text, and vice versa | test/ui/copy.test.ts | ✅ | 3 ms |
| UI-01 | Home: a valid code opens the Join screen with the group name | browser (phone) | ✅ | 2001 ms |
| UI-02 | Home: an invalid code shows the error and keeps focus on the box | browser (phone) | ✅ | 990 ms |
| UI-03 | /j/<code> opens Join directly; an already-joined browser goes straight in | browser (phone) | ✅ | 2148 ms |
| UI-04 | Joining as a new person lands inside the group with a welcome message | browser (phone) | ✅ | 1848 ms |
| UI-05 | Choosing a pre-added name in the dropdown joins as that person | browser (phone) | ✅ | 1904 ms |
| UI-06 | A new person typing a name already in the group is asked "Is that you?"; Yes leads to their PIN | browser (phone) | ✅ | 2505 ms |
| UI-07 | PINs that don't match are caught before sending | browser (phone) | ✅ | 1820 ms |
| UI-08 | Sign back in on a second browser by choosing your own name | browser (phone) | ✅ | 2481 ms |
| UI-09 | Wrong PIN shows the message and two help buttons; the 5th wrong PIN locks the name | browser (phone) | ✅ | 2990 ms |
| UI-10 | Request a group → waiting → approved → moved in automatically | browser (phone) | ✅ | 2769 ms |
| UI-11 | Declined request → message → 'Send a new request' | browser (phone) | ✅ | 2302 ms |
| UI-12 | 360 px wide: no sideways scrolling on any Section 1 screen | browser (phone) | ✅ | 4085 ms |
| UI-14 | Keyboard only: join with Tab and Enter; errors are announced | browser (phone) | ✅ | 1762 ms |
| UI-15 | The dropdown lists everyone in the group; joined names lead to Enter your PIN, added names to Create a PIN (round 3) | browser (phone) | ✅ | 3591 ms |
| UI-16 | PIN boxes: exactly 4, numbers visible as typed | browser (phone) | ✅ | 1589 ms |
| UI-17 | PIN hint: can't contain the PIN; "Show my hint" after choosing your name | browser (phone) | ✅ | 3087 ms |
| UI-18 | Home has no heading, intro or card title (review round 1); only the wordmark (G57) | browser (phone) | ✅ | 859 ms |
| UI-19 | PIN match is checked the moment the 4th number is typed, on Join and Start a group (GR-3) | browser (phone) | ✅ | 2152 ms |
| UI-20 | Join is answered in order: dropdown first, then name (new people only), then PIN block (GR-2) | browser (phone) | ✅ | 1687 ms |
| UI-21 | Every dropdown uses the phone's own picker (GR-4) | browser (phone) | ✅ | 2053 ms |
| UI-22 | "I don't have a PIN yet" explains and switches to a new, distinguishing name (round 3) | browser (phone) | ✅ | 2846 ms |
| UI-23 | "I can't remember my PIN" shows the hint and says to ask the organiser (round 3) | browser (phone) | ✅ | 2488 ms |
| UI-24 | Dark mode: outline buttons have a visible surface and border (global flag, round 3) | browser (phone) | ✅ | 901 ms |
| UI-01 | Home: a valid code opens the Join screen with the group name | browser (desktop) | ✅ | 1846 ms |
| UI-02 | Home: an invalid code shows the error and keeps focus on the box | browser (desktop) | ✅ | 1044 ms |
| UI-04 | Joining as a new person lands inside the group with a welcome message | browser (desktop) | ✅ | 1861 ms |
| UI-18 | Home has no heading, intro or card title (review round 1); only the wordmark (G57) | browser (desktop) | ✅ | 864 ms |
| UI-25 | My list: empty, add with checks, link on the item, who can see it, star order, edit (SC-20 to SC-24, SC-27) | browser (phone) | ✅ | 3560 ms |
| UI-26 | Remove, restore, delete forever; what the giver sees (SC-25, SC-26, SC-35) | browser (phone) | ✅ | 2674 ms |
| UI-27 | Everyone: hidden items, I'll get this, fair share, someone faster, pop-up (SC-28 to SC-32) | browser (phone) | ✅ | 2889 ms |
| UI-28 | My claims: bought grouping, Are you sure, Updated, off-list gift only for the giver (SC-33, SC-34, SC-36) | browser (phone) | ✅ | 3624 ms |
| ITM-14 | Freshness: another member's change shows within 5 seconds, and at once on a tab switch (SC-37) | browser (phone) | ✅ | 7452 ms |
| UI-25 | My list: empty, add with checks, link on the item, who can see it, star order, edit (SC-20 to SC-24, SC-27) | browser (desktop) | ✅ | 3460 ms |
| UI-27 | Everyone: hidden items, I'll get this, fair share, someone faster, pop-up (SC-28 to SC-32) | browser (desktop) | ✅ | 2652 ms |
| REV-08 | tap an element, comment on it; the tapped button isn't pressed | browser (phone) | ✅ | 623 ms |
| REV-09 | whole-screen comments, and re-checking a resolved comment | browser (phone) | ✅ | 503 ms |
| REV-10 | no Comment button where the tool is off | browser (phone) | ✅ | 281 ms |
| REV-11 | Review changes: goes to each resolved comment, points at it, and confirms or re-opens | browser (phone) | ✅ | 2275 ms |
| REV-08 | tap an element, comment on it; the tapped button isn't pressed | browser (desktop) | ✅ | 603 ms |
| REV-11 | Review changes: goes to each resolved comment, points at it, and confirms or re-opens | browser (desktop) | ✅ | 2241 ms |
| UI-31 | brand theme in light mode | browser (phone) | ✅ | 384 ms |
| UI-31 | brand theme in dark mode | browser (phone) | ✅ | 361 ms |
| PROTO-01 | SC-01 Join from an invite link | prototype scenarios | ✅ | 1948 ms |
| PROTO-02 | SC-02 Type a group code | prototype scenarios | ✅ | 2519 ms |
| PROTO-03 | SC-03 Join under a name the organiser added | prototype scenarios | ✅ | 1780 ms |
| PROTO-04 | SC-04 Same name as someone already in the group | prototype scenarios | ✅ | 2339 ms |
| PROTO-05 | SC-05 Sign back in on a new device, using the hint | prototype scenarios | ✅ | 1608 ms |
| PROTO-06 | SC-06 Wrong PIN, then too many wrong PINs | prototype scenarios | ✅ | 3325 ms |
| PROTO-15 | SC-13 Types their name instead of choosing it | prototype scenarios | ✅ | 1298 ms |
| PROTO-09 | SC-09 Start a new group (approved) | prototype scenarios | ✅ | 2493 ms |
| PROTO-10 | SC-10 Start a new group (declined) | prototype scenarios | ✅ | 1984 ms |
| PROTO-07 | SC-07 PIN typo while joining | prototype scenarios | ✅ | 984 ms |
| PROTO-08 | SC-08 Broken invite link | prototype scenarios | ✅ | 728 ms |
| PROTO-12 | SC-12 Too many attempts from one network | prototype scenarios | ✅ | 1155 ms |
| PROTO-00 | every scenario card uses the shared group data and opens its start screen | prototype scenarios | ✅ | 1225 ms |
| PROTO-13 | "Works as expected" puts a green check on the scenario and counts it | prototype scenarios | ✅ | 128 ms |
| PROTO-14 | A global change on the Join screen appears in every scenario that shows Join, and only those | prototype scenarios | ✅ | 1277 ms |
| PROTO-20 | SC-20 Add a first item, with a link | prototype scenarios | ✅ | 1769 ms |
| PROTO-21 | SC-21 Something like this, with 3 links | prototype scenarios | ✅ | 1767 ms |
| PROTO-22 | SC-22 An item only Alex and Jo can see | prototype scenarios | ✅ | 1816 ms |
| PROTO-23 | SC-23 Star and unstar | prototype scenarios | ✅ | 2453 ms |
| PROTO-24 | SC-24 Edit an item and who can see it | prototype scenarios | ✅ | 1461 ms |
| PROTO-25 | SC-25 Remove an item, then restore it | prototype scenarios | ✅ | 2225 ms |
| PROTO-26 | SC-26 Delete a removed item forever | prototype scenarios | ✅ | 1375 ms |
| PROTO-27 | SC-27 Every mistake on the item form | prototype scenarios | ✅ | 1372 ms |
| PROTO-28 | SC-28 Everyone: Sam's list, starred first | prototype scenarios | ✅ | 899 ms |
| PROTO-29 | SC-29 Jo can't see an item shared only with Alex | prototype scenarios | ✅ | 833 ms |
| PROTO-30 | SC-30 Get an item | prototype scenarios | ✅ | 1997 ms |
| PROTO-31 | SC-31 Someone was faster | prototype scenarios | ✅ | 1457 ms |
| PROTO-32 | SC-32 Leave some for others (fair share) | prototype scenarios | ✅ | 2746 ms |
| PROTO-33 | SC-33 Bought, then change your mind | prototype scenarios | ✅ | 1412 ms |
| PROTO-34 | SC-34 Sam changes an item Alex is getting | prototype scenarios | ✅ | 931 ms |
| PROTO-35 | SC-35 Sam removes, then deletes, an item Alex is getting | prototype scenarios | ✅ | 6656 ms |
| PROTO-36 | SC-36 Something not on Jo's list | prototype scenarios | ✅ | 1401 ms |
| PROTO-37 | SC-37 Another member's change appears by itself | prototype scenarios | ✅ | 889 ms |

## Run history (newest first)
<!-- history:start -->
| When | Code version | Result | Env checks | Tests |
|---|---|---|---|---|
| 2026-12-02 04:59 UTC | `09d51c8` + uncommitted changes | ✅ PASS | 11/11 | 198/198 |
| 2026-12-02 04:13 UTC | `64e09ca` + uncommitted changes | ✅ PASS | 11/11 | 149/149 |
| 2026-12-02 03:59 UTC | `7c31846` + uncommitted changes | ✅ PASS | 11/11 | 146/146 |
| 2026-12-02 03:52 UTC | `12b61a0` + uncommitted changes | ✅ PASS | 11/11 | 146/146 |
| 2026-12-02 03:40 UTC | `825e8b4` + uncommitted changes | ✅ PASS | 11/11 | 145/145 |
| 2026-12-02 03:36 UTC | `825e8b4` + uncommitted changes | ❌ FAIL | 10/11 | 143/145 |
| 2026-12-02 02:54 UTC | `829b361` + uncommitted changes | ✅ PASS | 11/11 | 143/143 |
| 2026-12-02 02:33 UTC | `e787b15` + uncommitted changes | ✅ PASS | 11/11 | 143/143 |
| 2026-12-02 02:06 UTC | `da42465` + uncommitted changes | ✅ PASS | 11/11 | 143/143 |
| 2026-12-02 01:53 UTC | `756c1f1` + uncommitted changes | ✅ PASS | 11/11 | 143/143 |
| 2026-12-02 01:43 UTC | `0083a8d` + uncommitted changes | ✅ PASS | 11/11 | 140/140 |
| 2026-12-02 01:35 UTC | `e5e212e` + uncommitted changes | ✅ PASS | 11/11 | 139/139 |
| 2026-12-02 01:29 UTC | `9c5263a` + uncommitted changes | ✅ PASS | 11/11 | 138/138 |
| 2026-12-01 21:28 UTC | `fb1533f` + uncommitted changes | ✅ PASS | 11/11 | 138/138 |
| 2026-12-01 21:24 UTC | `fb1533f` + uncommitted changes | ❌ FAIL | 10/11 | 138/138 |
| 2026-12-01 18:04 UTC | `b180d7a` + uncommitted changes | ✅ PASS | 11/11 | 137/137 |
| 2026-12-01 17:46 UTC | `708bd9f` + uncommitted changes | ✅ PASS | 11/11 | 133/133 |
| 2026-12-01 17:28 UTC | `cdcc4d1` + uncommitted changes | ✅ PASS | 11/11 | 130/130 |
| 2026-12-01 16:54 UTC | `a048a13` + uncommitted changes | ✅ PASS | 11/11 | 119/119 |
| 2026-11-21 23:53 UTC | `8b62977` + uncommitted changes | ✅ PASS | 11/11 | 118/118 |
| 2026-11-21 23:50 UTC | `8b62977` + uncommitted changes | ❌ FAIL | 10/11 | 118/118 |
| 2026-11-21 23:16 UTC | `41b2991` | ✅ PASS | 11/11 | 102/102 |
| 2026-11-21 19:43 UTC | `9e41faa` | ✅ PASS | 11/11 | 102/102 |
| 2026-11-21 19:16 UTC | `35ef785` | ✅ PASS | 11/11 | 99/99 |
| 2026-11-21 19:05 UTC | `70c6af1` | ✅ PASS | 11/11 | 97/97 |
| 2026-11-21 18:43 UTC | `cb88b6c` | ✅ PASS | 10/10 | 81/81 |
| 2026-11-21 18:31 UTC | `192cf10` | ✅ PASS | 10/10 | 81/81 |
| 2026-11-21 18:23 UTC | `29c8de0` | ✅ PASS | 10/10 | 81/81 |
| 2026-11-21 18:02 UTC | `d4e8113` | ✅ PASS | 10/10 | 72/72 |
| 2026-11-21 17:24 UTC | `72aee5b` | ✅ PASS | 9/9 | 46/46 |
| 2026-11-21 17:06 UTC | `7a10a5d` | ✅ PASS | 9/9 | 23/23 |
| 2026-11-21 17:04 UTC | `d4234dc` + uncommitted changes | ✅ PASS | 9/9 | 23/23 |
<!-- history:end -->
