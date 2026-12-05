# Test Results

Generated automatically by `npm run verify` (`scripts/verify.mjs`). **Don't edit by hand.** What each test means is described in [TEST_PLAN.md](TEST_PLAN.md).

## Latest run

| | |
|---|---|
| **Result** | ✅ **PASS**: stable baseline |
| **When** | 2026-12-05 15:37 UTC |
| **Code version** | `7ca496b` (plus uncommitted changes) |
| **Environment** | Node v22.23.5, local (this container), no Cloudflare account used |
| **Environment checks** | 11 of 11 passed |
| **Automated tests** | 236 of 236 passed |

### Environment checks
| ID | Check | Result | Detail |
|---|---|---|---|
| ENV-01 | Clean install from lockfile (npm ci) | ✅ | 199 packages installed |
| ENV-02 | Security audit (npm audit) | ✅ | 0 vulnerabilities |
| ENV-03 | Type check (src, tests, scripts) | ✅ | no type errors |
| ENV-04 | Production build | ✅ | web app + Worker built |
| ENV-05 | Migrations apply to an empty database | ✅ | 25 SQL statements applied |
| ENV-06 | Automated test suite (Vitest) | ✅ | 145/145 tests passed |
| ENV-07 | API health check reaches the database | ✅ | {"ok":true,"env":"local"} |
| ENV-08 | Invite path /j/<code> serves the app (FR-1.10) | ✅ | HTTP 200 |
| ENV-09 | Unknown API path returns a JSON 404 | ✅ | HTTP 404 {"error":"not_found","message":"Not found."} |
| ENV-10 | End-to-end browser tests (Playwright) | ✅ | 52/52 browser tests passed |
| ENV-11 | Prototype builds and every scenario walks as described | ✅ | 39/39 scenario walkthroughs passed |

### Automated tests
| ID | Test | Area | Result | Time |
|---|---|---|---|---|
| SET-01 | the code is shown to the requester at once, and again on their Waiting screen | §7.1 the group code is given when you ask | ✅ | 53 ms |
| SET-02 | [SET-03] before approval the code says 'waiting'; after approval it's the group's code | §7.1 the group code is given when you ask | ✅ | 191 ms |
| SET-04 | a declined request's code never works, and is never given out again | §7.1 the group code is given when you ask | ✅ | 112 ms |
| SET-05 | codes never clash with existing groups or other reserved codes | §7.1 the group code is given when you ask | ✅ | 473 ms |
| PPL-01 | only the creator may add names; anyone else gets 404 | §7.2 the creator adds names | ✅ | 427 ms |
| PPL-02 | [PPL-04] names are saved as Not joined yet; each person then makes their own PIN (G47) | §7.2 the creator adds names | ✅ | 1219 ms |
| PPL-03 | names already in the group or typed twice are refused under their box; nothing saved | §7.2 the creator adds names | ✅ | 245 ms |
| OUT-01 | [OUT-02] signs out this device only; the code and PIN get back in | §7.3 sign out | ✅ | 307 ms |
| OUT-03 | signing out needs the group's own cookie | §7.3 sign out | ✅ | 112 ms |
| RST-01 | A: a signed-in device sets a new PIN; it works everywhere, other devices stay signed in | §7.4 forgotten PIN (S-2: nobody with only the code can take over a name) | ✅ | 344 ms |
| RST-02 | A needs to be signed in as that person: the code alone can't set a PIN | §7.4 forgotten PIN (S-2: nobody with only the code can take over a name) | ✅ | 99 ms |
| RST-03 | [RST-04] B: asking is tied to this browser; one open request per person | §7.4 forgotten PIN (S-2: nobody with only the code can take over a name) | ✅ | 372 ms |
| RST-05 | [RST-06] after the admin approves, only the browser that asked can create the new PIN | §7.4 forgotten PIN (S-2: nobody with only the code can take over a name) | ✅ | 807 ms |
| RST-07 | declined: the PIN stays the same and the asking device is told | §7.4 forgotten PIN (S-2: nobody with only the code can take over a name) | ✅ | 430 ms |
| RST-08 | a reset without an in-app request works as before: the next PIN entered becomes the new one | §7.4 forgotten PIN (S-2: nobody with only the code can take over a name) | ✅ | 364 ms |
| RST-09 | asking needs a real code and a joined name, with the usual limits; nothing leaks | §7.4 forgotten PIN (S-2: nobody with only the code can take over a name) | ✅ | 495 ms |
| RST-10 | pinreset.decline needs protocol 1.2 and an open request | §7.4 forgotten PIN (S-2: nobody with only the code can take over a name) | ✅ | 203 ms |
| ADM-01 | admin endpoints need the right key, and are switched off when no key is configured | test/api/admin.test.ts | ✅ | 154 ms |
| ADM-02 | repeated wrong keys from one network are rate-limited | test/api/admin.test.ts | ✅ | 260 ms |
| ADM-03 | group.create makes a group with a code in the right format and an invite link | test/api/admin.test.ts | ✅ | 188 ms |
| ADM-04 | member.add adds people as not joined yet; duplicate names are refused at plan time | test/api/admin.test.ts | ✅ | 604 ms |
| ADM-05 | member.remove deletes their items, releases their claims, leaves notes for claimers and signs them out | test/api/admin.test.ts | ✅ | 744 ms |
| ADM-06 | member.resetPin signs them out, clears the hint and lifts a lock; not for people who haven't joined | test/api/admin.test.ts | ✅ | 386 ms |
| ADM-07 | request.approve and request.decline; the expect guard stops acting on the wrong request | test/api/admin.test.ts | ✅ | 502 ms |
| ADM-09 | group.setFairShare changes the buffer within 0.5 to 3 | test/api/admin.test.ts | ✅ | 265 ms |
| ADM-10 | planning writes nothing except the stored plan | test/api/admin.test.ts | ✅ | 368 ms |
| ADM-11 | apply is all or nothing: if the state changed after the checks, the whole batch rolls back | test/api/admin.test.ts | ✅ | 444 ms |
| ADM-12 | a plan is refused if anything changed since it was reviewed | test/api/admin.test.ts | ✅ | 506 ms |
| ADM-13 | the same change set is applied only once; repeating apply returns the first result | test/api/admin.test.ts | ✅ | 321 ms |
| ADM-14 | the audit log records each change set, without codes, PINs, hints or the key | test/api/admin.test.ts | ✅ | 238 ms |
| ADM-15 | reading: requests, groups and one group's people with their states | test/api/admin.test.ts | ✅ | 119 ms |
| ADM-16 | change sets are checked strictly: version, IDs, unknown ops or fields, references and limits | test/api/admin.test.ts | ✅ | 213 ms |
| ADM-17 | plans expire after 24 hours | test/api/admin.test.ts | ✅ | 105 ms |
| ADM-18 | unexpected errors show a detail only to a verified admin, and never in prod | test/api/admin.test.ts | ✅ | 45 ms |
| ADM-19 | member.add as joined (1.1): joined with no PIN; the first PIN entered becomes theirs; 1.0 refuses it | test/api/admin.test.ts | ✅ | 545 ms |
| ADM-20 | joined_via records how each member became joined, and a later sign-in or PIN reset doesn't change it | test/api/admin.test.ts | ✅ | 937 ms |
| ADM-21 | prod joining rule (G47): adding people already joined is refused on prod; the normal add still works there | test/api/admin.test.ts | ✅ | 100 ms |
| REQ-01 | submitting a request stores it as pending and sets a request cookie | test/api/groupRequests.test.ts | ✅ | 56 ms |
| — | [REQ-01b] request fields are validated | test/api/groupRequests.test.ts | ✅ | 11 ms |
| REQ-07 | a hint given with a request carries over to the new member when approved | test/api/groupRequests.test.ts | ✅ | 95 ms |
| REQ-02 | while pending, the status check says pending | test/api/groupRequests.test.ts | ✅ | 50 ms |
| REQ-03 | approval creates the group with the requester as first member and moves the browser in | test/api/groupRequests.test.ts | ✅ | 260 ms |
| REQ-04 | a declined request reports declined and creates no group | test/api/groupRequests.test.ts | ✅ | 87 ms |
| REQ-05 | more than 5 requests from one network in an hour are blocked | test/api/groupRequests.test.ts | ✅ | 232 ms |
| REQ-06 | no request cookie → 404 no_request | test/api/groupRequests.test.ts | ✅ | 1 ms |
| ID-22 | after an admin PIN reset, recovery reports pinWasReset (G25) | test/api/groupRequests.test.ts | ✅ | 277 ms |
| CFG-01 | without a proper PIN pepper the API refuses to run (fails closed) | test/api/groupRequests.test.ts | ✅ | 8 ms |
| ID-01 | join with a valid code creates a joined member and sets a cookie | joining | ✅ | 123 ms |
| ID-02 | unknown and malformed codes give the same generic error | joining | ✅ | 91 ms |
| ID-03 | a display name already in use is rejected with a helpful message | joining | ✅ | 153 ms |
| ID-04 | picking a pending name on first visit sets the PIN and joins | joining | ✅ | 216 ms |
| ID-05 | the member cookie is HttpOnly, Secure, SameSite=Lax, one per group | joining | ✅ | 110 ms |
| ID-06 | only the token's hash is stored; the raw token is not in the database | joining | ✅ | 141 ms |
| ID-11 | PIN must be exactly 4 numbers (TPM UI review round 1) | joining | ✅ | 113 ms |
| ID-23 | optional PIN hint: saved, max 40 characters, can't contain the PIN (G29) | joining | ✅ | 220 ms |
| ID-24 | the hint endpoint returns a joined member's hint only; lookup never includes hints | joining | ✅ | 408 ms |
| ID-25 | an admin PIN reset also clears the hint | joining | ✅ | 151 ms |
| ID-12 | PINs are stored as salted HMACs with the pepper, never as plain text | joining | ✅ | 205 ms |
| ID-14 | codes work with or without the dash, in any case | joining | ✅ | 169 ms |
| ID-20 | a pending member has no session until they set a PIN | joining | ✅ | 82 ms |
| ID-21 | lookup shows the group name and member names (pending flagged), not removed members | joining | ✅ | 170 ms |
| ID-07 | correct PIN on a new browser issues a new token; the old device stays signed in | recovery | ✅ | 248 ms |
| ID-08 | a wrong PIN is rejected and counted | recovery | ✅ | 177 ms |
| ID-09 | 5 wrong PINs lock the name for 15 minutes, even against the correct PIN | recovery | ✅ | 573 ms |
| ID-10 | after the lock expires the correct PIN works and the count resets | recovery | ✅ | 224 ms |
| ID-18 | an admin PIN reset signs the member out everywhere; their next PIN becomes the new one | recovery | ✅ | 299 ms |
| ID-16 | one browser in several groups: /api/me lists them all | sessions | ✅ | 241 ms |
| ID-17 | a removed member's tokens stop working | sessions | ✅ | 133 ms |
| ID-19 | data-changing requests without the app header, or from another site, are blocked | sessions | ✅ | 24 ms |
| — | [ID-13a] 10 failed attempts from one IP in 15 minutes → further attempts blocked | rate limits and logging | ✅ | 641 ms |
| — | [ID-13b] more than 30 attempts on one code in an hour → blocked | rate limits and logging | ✅ | 1349 ms |
| — | [ID-13c] rate-limit keys don't store IP addresses or codes in plain text | rate limits and logging | ✅ | 9 ms |
| ID-15 | codes, PINs and tokens never appear in logs | rate limits and logging | ✅ | 158 ms |
| ID-26 | who's in a group: only its signed-in members see the names, the invite link and which one is them (G19) | test/api/identity.test.ts | ✅ | 182 ms |
| ITM-01 | [ITM-12] exact item: 0 or 1 link; links optional; bad addresses refused | My list: items | ✅ | 279 ms |
| ITM-02 | something like this: up to 5 links; a 6th is refused | My list: items | ✅ | 240 ms |
| ITM-03 | limits match the database: title 1–100, describe it up to 500, friendly field errors | My list: items | ✅ | 191 ms |
| ITM-04 | [ITM-05] editing updates the changed time; starring alone doesn't | My list: items | ✅ | 542 ms |
| ITM-06 | 'only these people' allows joined people other than the owner, at least one | My list: items | ✅ | 435 ms |
| ITM-07 | an item shared only with people who have left shows 'nobody else' to its owner | My list: items | ✅ | 320 ms |
| ITM-08 | only the owner can edit, remove or delete (others get 404, like a missing item) | My list: items | ✅ | 257 ms |
| ITM-09 | order: starred first, then newest, on My list and on Everyone (G52) | My list: items | ✅ | 378 ms |
| ITM-10 | [LIF-01] [LIF-02] remove → restore any time; delete forever only from Removed; claims kept | My list: items | ✅ | 755 ms |
| ITM-13 | [DSH-02] every change bumps the group version | My list: items | ✅ | 555 ms |
| ITM-04 | a stale edit gets 409 item_changed | My list: items | ✅ | 239 ms |
| VIS-01 | the owner never receives claim information, in any item state | What each viewer receives | ✅ | 667 ms |
| VIS-02 | [CLM-08] hidden items are never sent to others, not even a count; claiming one is 404 | What each viewer receives | ✅ | 560 ms |
| VIS-03 | Bought is sent only to the claimer | What each viewer receives | ✅ | 574 ms |
| VIS-04 | others see '[Name] is getting this' | What each viewer receives | ✅ | 420 ms |
| VIS-05 | Updated shows for the claimer after an edit, and clears with Got it | What each viewer receives | ✅ | 698 ms |
| VIS-06 | [VIS-07] [LIF-03] removed: others see 'Removed by'; deleted forever: only the claimer gets a note | What each viewer receives | ✅ | 813 ms |
| VIS-09 | who an item is shared with is sent only to its owner | What each viewer receives | ✅ | 303 ms |
| VIS-10 | no list response ever contains PIN hashes, salts or tokens | What each viewer receives | ✅ | 405 ms |
| DSH-01 | Everyone: one section per joined person except me, A–Z, even when empty | What each viewer receives | ✅ | 220 ms |
| DSH-03 | the version check is one statement and needs the group's cookie | What each viewer receives | ✅ | 70 ms |
| CLM-06 | [CLM-07] [CLM-10] claim → in My claims; can't claim your own; unclaim → available again | Claims | ✅ | 403 ms |
| CLM-09 | can't claim a removed item | Claims | ✅ | 186 ms |
| CLM-11 | mark bought, then unmark | Claims | ✅ | 538 ms |
| CLM-12 | My claims: a section for every joined person except me, A–Z | Claims | ✅ | 1163 ms |
| CLM-13 | simultaneous claims: one succeeds, the others hear who was faster | Claims | ✅ | 749 ms |
| FS-01 | warning at 3 of 5, 4 of 6, 6 of 10; none at 2 of 5, 5 of 10, or on lists of 4 or fewer | Fair share (G45) | ✅ | 2435 ms |
| FS-02 | removed items and off-list gifts don't count | Fair share (G45) | ✅ | 694 ms |
| FS-03 | [FS-04] the warning comes on every claim over the line; 'Get it anyway' records the override | Fair share (G45) | ✅ | 537 ms |
| FS-06 | [FS-07] the reminder appears and clears; the owner never gets fair-share information | Fair share (G45) | ✅ | 985 ms |
| OFF-01 | returned only to the giver: never to the person it's for, never to others | Off-list gifts (FR-5.9) | ✅ | 681 ms |
| OFF-02 | stopping an off-list gift deletes it | Off-list gifts (FR-5.9) | ✅ | 171 ms |
| OFF-03 | only the giver edits name, link and notes; the person it's for and others get 404 and never see it | Editing an off-list gift (dev comment C2) | ✅ | 863 ms |
| — | lists need the group's own cookie: other groups and strangers get 404 | Access | ✅ | 142 ms |
| — | changes need the CSRF header | Access | ✅ | 65 ms |
| REV-01 | the comment tool is off unless switched on, and never on prod | test/api/review.test.ts | ✅ | 10 ms |
| REV-02 | a comment is saved with what was tapped; the group code is removed from the address; the CSRF rule applies | test/api/review.test.ts | ✅ | 99 ms |
| REV-03 | My comments shows only mine; a signed-in member sees theirs from any browser, with their name | test/api/review.test.ts | ✅ | 375 ms |
| REV-04 | the engineer resolves through the admin protocol (1.1); the reviewer sees Re-check, then confirms | test/api/review.test.ts | ✅ | 343 ms |
| REV-05 | Still not right re-opens with the history kept; a plan made before the re-open is stale | test/api/review.test.ts | ✅ | 308 ms |
| REV-06 | only open comments of mine can be deleted | test/api/review.test.ts | ✅ | 219 ms |
| REV-07 | comments are rate-limited per network | test/api/review.test.ts | ✅ | 2203 ms |
| SCH-01 | are enforced (a member must belong to a real group) | foreign keys | ✅ | 14 ms |
| SCH-02 | group code must be exactly 8 characters (G2) | groups | ✅ | 9 ms |
| SCH-03 | group codes are unique | groups | ✅ | 20 ms |
| SCH-04 | group name max 60 characters (G1) | groups | ✅ | 20 ms |
| SCH-05 | display names are unique in a group, ignoring case (Q12) | members | ✅ | 32 ms |
| SCH-06 | the same name is fine in a different group | members | ✅ | 47 ms |
| SCH-07 | a removed member's name can be reused (G12 interim) | members | ✅ | 38 ms |
| SCH-08 | display name max 30 characters (G4) | members | ✅ | 25 ms |
| SCH-09 | title max 100 characters (G6) and must not be blank | items | ✅ | 58 ms |
| SCH-10 | deleted items must record when they were deleted | items | ✅ | 52 ms |
| SCH-11 | archived items must belong to an archive batch | items | ✅ | 32 ms |
| SCH-12 | mode and visibility only accept the glossary values | items | ✅ | 41 ms |
| SCH-13 | need a URL or a description | product links | ✅ | 55 ms |
| SCH-14 | at most 5 positions per item (G8) | product links | ✅ | 111 ms |
| SCH-15 | a price needs a currency, and is a whole non-negative number (G16) | product links | ✅ | 70 ms |
| SCH-16 | URLs must look like http(s) links | product links | ✅ | 51 ms |
| CLM-01 | a second live claim on the same item is rejected | claims (NFR-2: at most one live claim per item) | ✅ | 88 ms |
| CLM-02 | a frozen claim (archived item) also blocks a second claim | claims (NFR-2: at most one live claim per item) | ✅ | 93 ms |
| CLM-03 | after a claim is released, someone else can claim | claims (NFR-2: at most one live claim per item) | ✅ | 85 ms |
| CLM-04 | simultaneous claims: exactly one succeeds | claims (NFR-2: at most one live claim per item) | ✅ | 1079 ms |
| CLM-05 | a released claim must record when it was released | claims (NFR-2: at most one live claim per item) | ✅ | 60 ms |
| SCH-17 | deleting an item removes its links, visibility rows and all claims | permanent delete (FR-7.2, G14) | ✅ | 161 ms |
| SCH-18 | members.joined_via: required when joined, empty when pending, never changed (migration 0005) | test/schema/constraints.test.ts | ✅ | 131 ms |
| — | is prod, with its own Worker and database | REL-12 prod config | ✅ | 2 ms |
| — | never switches on the dev Comment tool | REL-12 prod config | ✅ | 0 ms |
| — | keeps the same app settings as dev apart from the environment and review tool | REL-12 prod config | ✅ | 0 ms |
| — | refuses a deploy without the go-ahead | REL-12 prod config | ✅ | 36 ms |
| SMK-01 | all 15 tables exist | test/schema/smoke.test.ts | ✅ | 15 ms |
| UI-13 | every C- ID in the interaction maps exists in copy.ts with the same text, and vice versa | test/ui/copy.test.ts | ✅ | 5 ms |
| UI-01 | Home: a valid code opens the Join screen with the group name | browser (phone) | ✅ | 2314 ms |
| UI-02 | Home: an invalid code shows the error and keeps focus on the box | browser (phone) | ✅ | 1112 ms |
| UI-03 | /j/<code> opens Join directly; an already-joined browser goes straight in | browser (phone) | ✅ | 2608 ms |
| UI-04 | Joining as a new person lands inside the group with a welcome message | browser (phone) | ✅ | 2092 ms |
| UI-05 | Choosing a pre-added name in the dropdown joins as that person | browser (phone) | ✅ | 2171 ms |
| UI-06 | A new person typing a name already in the group is asked "Is that you?"; Yes leads to their PIN | browser (phone) | ✅ | 2663 ms |
| UI-07 | PINs that don't match are caught before sending | browser (phone) | ✅ | 2072 ms |
| UI-08 | Sign back in on a second browser by choosing your own name | browser (phone) | ✅ | 2633 ms |
| UI-09 | Wrong PIN shows the message and two help buttons; the 5th wrong PIN locks the name | browser (phone) | ✅ | 3210 ms |
| UI-10 | Request a group → waiting → approved → moved in automatically | browser (phone) | ✅ | 3022 ms |
| UI-11 | Declined request → message → 'Send a new request' | browser (phone) | ✅ | 2731 ms |
| UI-12 | 360 px wide: no sideways scrolling on any Section 1 screen | browser (phone) | ✅ | 4726 ms |
| UI-14 | Keyboard only: join with Tab and Enter; errors are announced | browser (phone) | ✅ | 1999 ms |
| UI-15 | The dropdown lists everyone in the group; joined names lead to Enter your PIN, added names to Create a PIN (round 3) | browser (phone) | ✅ | 4323 ms |
| UI-16 | PIN boxes: exactly 4, numbers visible as typed | browser (phone) | ✅ | 1834 ms |
| UI-17 | PIN hint: can't contain the PIN; "Show my hint" after choosing your name | browser (phone) | ✅ | 3437 ms |
| UI-18 | Home has no heading, intro or card title (review round 1); only the wordmark (G57) | browser (phone) | ✅ | 805 ms |
| UI-19 | PIN match is checked the moment the 4th number is typed, on Join and Start a group (GR-3) | browser (phone) | ✅ | 2060 ms |
| UI-20 | Join is answered in order: dropdown first, then name (new people only), then PIN block (GR-2) | browser (phone) | ✅ | 1543 ms |
| UI-21 | Every dropdown uses the phone's own picker (GR-4) | browser (phone) | ✅ | 2125 ms |
| UI-22 | "I don't have a PIN yet" explains and switches to a new, distinguishing name (round 3) | browser (phone) | ✅ | 3125 ms |
| UI-23 | "I can't remember my PIN" shows the hint and says to ask the organiser (round 3) | browser (phone) | ✅ | 2685 ms |
| UI-24 | Dark mode: outline buttons have a visible surface and border (global flag, round 3) | browser (phone) | ✅ | 1030 ms |
| UI-01 | Home: a valid code opens the Join screen with the group name | browser (desktop) | ✅ | 1540 ms |
| UI-02 | Home: an invalid code shows the error and keeps focus on the box | browser (desktop) | ✅ | 1082 ms |
| UI-04 | Joining as a new person lands inside the group with a welcome message | browser (desktop) | ✅ | 2147 ms |
| UI-18 | Home has no heading, intro or card title (review round 1); only the wordmark (G57) | browser (desktop) | ✅ | 993 ms |
| UI-25 | My list: empty, add with checks, link on the item, who can see it, star order, edit (SC-20 to SC-24, SC-27) | browser (phone) | ✅ | 3969 ms |
| UI-37 | BUG-013: a tap outside a form keeps it open; closing with something typed asks first | browser (phone) | ✅ | 2795 ms |
| UI-26 | Remove, restore, delete forever; what the giver sees (SC-25, SC-26, SC-35) | browser (phone) | ✅ | 2831 ms |
| UI-27 | Everyone: hidden items, I'll get this, fair share, someone faster, pop-up (SC-28 to SC-32) | browser (phone) | ✅ | 3330 ms |
| UI-28 | My claims: bought grouping, Are you sure, Updated, off-list gift only for the giver (SC-33, SC-34, SC-36) | browser (phone) | ✅ | 4817 ms |
| ITM-14 | Freshness: another member's change shows within 5 seconds, and at once on a tab switch (SC-37) | browser (phone) | ✅ | 7364 ms |
| UI-25 | My list: empty, add with checks, link on the item, who can see it, star order, edit (SC-20 to SC-24, SC-27) | browser (desktop) | ✅ | 3958 ms |
| UI-27 | Everyone: hidden items, I'll get this, fair share, someone faster, pop-up (SC-28 to SC-32) | browser (desktop) | ✅ | 3264 ms |
| REV-08 | tap an element, comment on it; the tapped button isn't pressed | browser (phone) | ✅ | 729 ms |
| REV-09 | whole-screen comments, and re-checking a resolved comment | browser (phone) | ✅ | 563 ms |
| REV-10 | no Comment button where the tool is off | browser (phone) | ✅ | 341 ms |
| REV-11 | Review changes: goes to each resolved comment, points at it, and confirms or re-opens | browser (phone) | ✅ | 2317 ms |
| REV-12 | C5: the tester theme switch cycles Device → Light → Dark and is remembered; C6: on a wide screen the panel sits down the right edge, beside the app | browser (phone) | ✅ | 793 ms |
| REV-13 | C6: on a phone the panel stays a bottom sheet | browser (phone) | ✅ | 393 ms |
| REV-08 | tap an element, comment on it; the tapped button isn't pressed | browser (desktop) | ✅ | 697 ms |
| REV-11 | Review changes: goes to each resolved comment, points at it, and confirms or re-opens | browser (desktop) | ✅ | 2386 ms |
| UI-32 | The code is given when you ask; 'waiting' before approval; code + name + PIN on another device after (§7.1) | browser (phone) | ✅ | 3755 ms |
| UI-33 | The creator adds names, then shares the link; a named person picks their name and makes a PIN (§7.2) | browser (phone) | ✅ | 3988 ms |
| UI-34 | Sign out of this group on this device, with the code reminder (§7.3) | browser (phone) | ✅ | 3576 ms |
| UI-35 | Set a new PIN on a signed-in device (§7.4 A) | browser (phone) | ✅ | 3971 ms |
| UI-36 | Ask for a PIN reset from a new device; after approval only that device can create the new PIN (§7.4 B) | browser (phone) | ✅ | 5281 ms |
| UI-32 | The code is given when you ask; 'waiting' before approval; code + name + PIN on another device after (§7.1) | browser (desktop) | ✅ | 3815 ms |
| UI-33 | The creator adds names, then shares the link; a named person picks their name and makes a PIN (§7.2) | browser (desktop) | ✅ | 4100 ms |
| UI-31 | brand theme in light mode | browser (phone) | ✅ | 434 ms |
| UI-31 | brand theme in dark mode | browser (phone) | ✅ | 400 ms |
| PROTO-01 | SC-01 Join from an invite link | prototype scenarios | ✅ | 2029 ms |
| PROTO-02 | SC-02 Type a group code | prototype scenarios | ✅ | 2601 ms |
| PROTO-03 | SC-03 Join under a name the organiser added | prototype scenarios | ✅ | 1810 ms |
| PROTO-04 | SC-04 Same name as someone already in the group | prototype scenarios | ✅ | 2380 ms |
| PROTO-05 | SC-05 Sign back in on a new device, using the hint | prototype scenarios | ✅ | 1665 ms |
| PROTO-06 | SC-06 Wrong PIN, then too many wrong PINs | prototype scenarios | ✅ | 3408 ms |
| PROTO-15 | SC-13 Types their name instead of choosing it | prototype scenarios | ✅ | 1304 ms |
| PROTO-09 | SC-09 Start a new group (approved) | prototype scenarios | ✅ | 3373 ms |
| PROTO-10 | SC-10 Start a new group (declined) | prototype scenarios | ✅ | 2854 ms |
| PROTO-07 | SC-07 PIN typo while joining | prototype scenarios | ✅ | 1015 ms |
| PROTO-08 | SC-08 Broken invite link | prototype scenarios | ✅ | 765 ms |
| PROTO-12 | SC-12 Too many attempts from one network | prototype scenarios | ✅ | 1189 ms |
| PROTO-00 | every scenario card uses the shared group data and opens its start screen | prototype scenarios | ✅ | 1789 ms |
| PROTO-13 | "Works as expected" puts a green check on the scenario and counts it | prototype scenarios | ✅ | 141 ms |
| PROTO-14 | A global change on the Join screen appears in every scenario that shows Join, and only those | prototype scenarios | ✅ | 1410 ms |
| PROTO-20 | SC-20 Add a first item, with a link | prototype scenarios | ✅ | 1846 ms |
| PROTO-21 | SC-21 Something like this, with 3 links | prototype scenarios | ✅ | 1869 ms |
| PROTO-22 | SC-22 An item only Alex and Jo can see | prototype scenarios | ✅ | 1856 ms |
| PROTO-23 | SC-23 Star and unstar | prototype scenarios | ✅ | 2451 ms |
| PROTO-24 | SC-24 Edit an item and who can see it | prototype scenarios | ✅ | 1497 ms |
| PROTO-25 | SC-25 Remove an item, then restore it | prototype scenarios | ✅ | 2308 ms |
| PROTO-26 | SC-26 Delete a removed item forever | prototype scenarios | ✅ | 1391 ms |
| PROTO-27 | SC-27 Every mistake on the item form | prototype scenarios | ✅ | 1392 ms |
| PROTO-28 | SC-28 Everyone: Sam's list, starred first | prototype scenarios | ✅ | 915 ms |
| PROTO-29 | SC-29 Jo can't see an item shared only with Alex | prototype scenarios | ✅ | 827 ms |
| PROTO-30 | SC-30 Get an item | prototype scenarios | ✅ | 2082 ms |
| PROTO-31 | SC-31 Someone was faster | prototype scenarios | ✅ | 1507 ms |
| PROTO-32 | SC-32 Leave some for others (fair share) | prototype scenarios | ✅ | 2809 ms |
| PROTO-33 | SC-33 Bought, then change your mind | prototype scenarios | ✅ | 1412 ms |
| PROTO-34 | SC-34 Sam changes an item Alex is getting | prototype scenarios | ✅ | 929 ms |
| PROTO-35 | SC-35 Sam removes, then deletes, an item Alex is getting | prototype scenarios | ✅ | 6675 ms |
| PROTO-36 | SC-36 Something not on Jo's list | prototype scenarios | ✅ | 1452 ms |
| PROTO-37 | SC-37 Another member's change appears by itself | prototype scenarios | ✅ | 907 ms |
| PROTO-38 | SC-38 Ask for a group and save its code | prototype scenarios | ✅ | 2463 ms |
| PROTO-39 | SC-39 Use the code before it's approved | prototype scenarios | ✅ | 1170 ms |
| PROTO-40 | SC-40 Add the people in your group, then share the link | prototype scenarios | ✅ | 1843 ms |
| PROTO-41 | SC-41 Sign out of the group on a shared tablet | prototype scenarios | ✅ | 1745 ms |
| PROTO-42 | SC-42 Set a new PIN while signed in | prototype scenarios | ✅ | 1358 ms |
| PROTO-43 | SC-43 Ask for a PIN reset from a new phone | prototype scenarios | ✅ | 2949 ms |

## Run history (newest first)
<!-- history:start -->
| When | Code version | Result | Env checks | Tests |
|---|---|---|---|---|
| 2026-12-05 15:37 UTC | `7ca496b` + uncommitted changes | ✅ PASS | 11/11 | 236/236 |
| 2026-12-05 15:32 UTC | `7ca496b` + uncommitted changes | ❌ FAIL | 10/11 | 236/236 |
| 2026-12-03 02:43 UTC | `d8affa1` | ✅ PASS | 11/11 | 233/233 |
| 2026-12-03 02:27 UTC | `fa8efc1` + uncommitted changes | ✅ PASS | 11/11 | 233/233 |
| 2026-12-02 20:04 UTC | `c0a4b4d` + uncommitted changes | ✅ PASS | 11/11 | 233/233 |
| 2026-12-02 17:04 UTC | `731f4ed` + uncommitted changes | ✅ PASS | 11/11 | 232/232 |
| 2026-12-02 15:05 UTC | `02770cf` + uncommitted changes | ✅ PASS | 11/11 | 228/228 |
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
