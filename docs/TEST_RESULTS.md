# Test Results

Generated automatically by `npm run verify` (`scripts/verify.mjs`). **Don't edit by hand.** What each test means is described in [TEST_PLAN.md](TEST_PLAN.md).

## Latest run

| | |
|---|---|
| **Result** | ✅ **PASS**: stable baseline |
| **When** | 2026-12-01 17:46 UTC |
| **Code version** | `708bd9f` (plus uncommitted changes) |
| **Environment** | Node v22.23.5, local (this container), no Cloudflare account used |
| **Environment checks** | 11 of 11 passed |
| **Automated tests** | 133 of 133 passed |

### Environment checks
| ID | Check | Result | Detail |
|---|---|---|---|
| ENV-01 | Clean install from lockfile (npm ci) | ✅ | 200 packages installed |
| ENV-02 | Security audit (npm audit) | ✅ | 0 vulnerabilities |
| ENV-03 | Type check (src, tests, scripts) | ✅ | no type errors |
| ENV-04 | Production build | ✅ | web app + Worker built |
| ENV-05 | Migrations apply to an empty database | ✅ | 25 SQL statements applied |
| ENV-06 | Automated test suite (Vitest) | ✅ | 87/87 tests passed |
| ENV-07 | API health check reaches the database | ✅ | {"ok":true,"env":"local"} |
| ENV-08 | Invite path /j/<code> serves the app (FR-1.10) | ✅ | HTTP 200 |
| ENV-09 | Unknown API path returns a JSON 404 | ✅ | HTTP 404 {"error":"not_found","message":"Not found."} |
| ENV-10 | End-to-end browser tests (Playwright) | ✅ | 31/31 browser tests passed |
| ENV-11 | Prototype builds and every scenario walks as described | ✅ | 15/15 scenario walkthroughs passed |

### Automated tests
| ID | Test | Area | Result | Time |
|---|---|---|---|---|
| ADM-01 | admin endpoints need the right key, and are switched off when no key is configured | test/api/admin.test.ts | ✅ | 154 ms |
| ADM-02 | repeated wrong keys from one network are rate-limited | test/api/admin.test.ts | ✅ | 297 ms |
| ADM-03 | group.create makes a group with a code in the right format and an invite link | test/api/admin.test.ts | ✅ | 218 ms |
| ADM-04 | member.add adds people as not joined yet; duplicate names are refused at plan time | test/api/admin.test.ts | ✅ | 523 ms |
| ADM-05 | member.remove deletes their items, releases their claims, leaves notes for claimers and signs them out | test/api/admin.test.ts | ✅ | 759 ms |
| ADM-06 | member.resetPin signs them out, clears the hint and lifts a lock; not for people who haven't joined | test/api/admin.test.ts | ✅ | 403 ms |
| ADM-07 | request.approve and request.decline; the expect guard stops acting on the wrong request | test/api/admin.test.ts | ✅ | 441 ms |
| ADM-09 | group.setFairShare changes the buffer within 0.5 to 3 | test/api/admin.test.ts | ✅ | 285 ms |
| ADM-10 | planning writes nothing except the stored plan | test/api/admin.test.ts | ✅ | 449 ms |
| ADM-11 | apply is all or nothing: if the state changed after the checks, the whole batch rolls back | test/api/admin.test.ts | ✅ | 512 ms |
| ADM-12 | a plan is refused if anything changed since it was reviewed | test/api/admin.test.ts | ✅ | 560 ms |
| ADM-13 | the same change set is applied only once; repeating apply returns the first result | test/api/admin.test.ts | ✅ | 356 ms |
| ADM-14 | the audit log records each change set, without codes, PINs, hints or the key | test/api/admin.test.ts | ✅ | 257 ms |
| ADM-15 | reading: requests, groups and one group's people with their states | test/api/admin.test.ts | ✅ | 146 ms |
| ADM-16 | change sets are checked strictly: version, IDs, unknown ops or fields, references and limits | test/api/admin.test.ts | ✅ | 209 ms |
| ADM-17 | plans expire after 24 hours | test/api/admin.test.ts | ✅ | 116 ms |
| ADM-18 | unexpected errors show a detail only to a verified admin, and never in prod | test/api/admin.test.ts | ✅ | 69 ms |
| ADM-19 | member.add as joined (1.1): joined with no PIN; the first PIN entered becomes theirs; 1.0 refuses it | test/api/admin.test.ts | ✅ | 601 ms |
| ADM-20 | joined_via records how each member became joined, and a later sign-in or PIN reset doesn't change it | test/api/admin.test.ts | ✅ | 1046 ms |
| REQ-01 | submitting a request stores it as pending and sets a request cookie | test/api/groupRequests.test.ts | ✅ | 53 ms |
| — | [REQ-01b] request fields are validated | test/api/groupRequests.test.ts | ✅ | 8 ms |
| REQ-07 | a hint given with a request carries over to the new member when approved | test/api/groupRequests.test.ts | ✅ | 96 ms |
| REQ-02 | while pending, the status check says pending | test/api/groupRequests.test.ts | ✅ | 43 ms |
| REQ-03 | approval creates the group with the requester as first member and moves the browser in | test/api/groupRequests.test.ts | ✅ | 258 ms |
| REQ-04 | a declined request reports declined and creates no group | test/api/groupRequests.test.ts | ✅ | 60 ms |
| REQ-05 | more than 5 requests from one network in an hour are blocked | test/api/groupRequests.test.ts | ✅ | 218 ms |
| REQ-06 | no request cookie → 404 no_request | test/api/groupRequests.test.ts | ✅ | 2 ms |
| ID-22 | after an admin PIN reset, recovery reports pinWasReset (G25) | test/api/groupRequests.test.ts | ✅ | 281 ms |
| CFG-01 | without a proper PIN pepper the API refuses to run (fails closed) | test/api/groupRequests.test.ts | ✅ | 18 ms |
| ID-01 | join with a valid code creates a joined member and sets a cookie | joining | ✅ | 133 ms |
| ID-02 | unknown and malformed codes give the same generic error | joining | ✅ | 71 ms |
| ID-03 | a display name already in use is rejected with a helpful message | joining | ✅ | 173 ms |
| ID-04 | picking a pending name on first visit sets the PIN and joins | joining | ✅ | 203 ms |
| ID-05 | the member cookie is HttpOnly, Secure, SameSite=Lax, one per group | joining | ✅ | 112 ms |
| ID-06 | only the token's hash is stored; the raw token is not in the database | joining | ✅ | 122 ms |
| ID-11 | PIN must be exactly 4 numbers (TPM UI review round 1) | joining | ✅ | 123 ms |
| ID-23 | optional PIN hint: saved, max 40 characters, can't contain the PIN (G29) | joining | ✅ | 232 ms |
| ID-24 | the hint endpoint returns a joined member's hint only; lookup never includes hints | joining | ✅ | 418 ms |
| ID-25 | an admin PIN reset also clears the hint | joining | ✅ | 185 ms |
| ID-12 | PINs are stored as salted HMACs with the pepper, never as plain text | joining | ✅ | 281 ms |
| ID-14 | codes work with or without the dash, in any case | joining | ✅ | 224 ms |
| ID-20 | a pending member has no session until they set a PIN | joining | ✅ | 105 ms |
| ID-21 | lookup shows the group name and member names (pending flagged), not removed members | joining | ✅ | 183 ms |
| ID-07 | correct PIN on a new browser issues a new token; the old device stays signed in | recovery | ✅ | 280 ms |
| ID-08 | a wrong PIN is rejected and counted | recovery | ✅ | 183 ms |
| ID-09 | 5 wrong PINs lock the name for 15 minutes, even against the correct PIN | recovery | ✅ | 568 ms |
| ID-10 | after the lock expires the correct PIN works and the count resets | recovery | ✅ | 252 ms |
| ID-18 | an admin PIN reset signs the member out everywhere; their next PIN becomes the new one | recovery | ✅ | 333 ms |
| ID-16 | one browser in several groups: /api/me lists them all | sessions | ✅ | 282 ms |
| ID-17 | a removed member's tokens stop working | sessions | ✅ | 136 ms |
| ID-19 | data-changing requests without the app header, or from another site, are blocked | sessions | ✅ | 32 ms |
| — | [ID-13a] 10 failed attempts from one IP in 15 minutes → further attempts blocked | rate limits and logging | ✅ | 601 ms |
| — | [ID-13b] more than 30 attempts on one code in an hour → blocked | rate limits and logging | ✅ | 1562 ms |
| — | [ID-13c] rate-limit keys don't store IP addresses or codes in plain text | rate limits and logging | ✅ | 13 ms |
| ID-15 | codes, PINs and tokens never appear in logs | rate limits and logging | ✅ | 185 ms |
| REV-01 | the comment tool is off unless switched on, and never on prod | test/api/review.test.ts | ✅ | 13 ms |
| REV-02 | a comment is saved with what was tapped; the group code is removed from the address; the CSRF rule applies | test/api/review.test.ts | ✅ | 65 ms |
| REV-03 | My comments shows only mine; a signed-in member sees theirs from any browser, with their name | test/api/review.test.ts | ✅ | 429 ms |
| REV-04 | the engineer resolves through the admin protocol (1.1); the reviewer sees Re-check, then confirms | test/api/review.test.ts | ✅ | 359 ms |
| REV-05 | Still not right re-opens with the history kept; a plan made before the re-open is stale | test/api/review.test.ts | ✅ | 371 ms |
| REV-06 | only open comments of mine can be deleted | test/api/review.test.ts | ✅ | 227 ms |
| REV-07 | comments are rate-limited per network | test/api/review.test.ts | ✅ | 2572 ms |
| SCH-01 | are enforced (a member must belong to a real group) | foreign keys | ✅ | 19 ms |
| SCH-02 | group code must be exactly 8 characters (G2) | groups | ✅ | 13 ms |
| SCH-03 | group codes are unique | groups | ✅ | 30 ms |
| SCH-04 | group name max 60 characters (G1) | groups | ✅ | 24 ms |
| SCH-05 | display names are unique in a group, ignoring case (Q12) | members | ✅ | 42 ms |
| SCH-06 | the same name is fine in a different group | members | ✅ | 53 ms |
| SCH-07 | a removed member's name can be reused (G12 interim) | members | ✅ | 45 ms |
| SCH-08 | display name max 30 characters (G4) | members | ✅ | 24 ms |
| SCH-09 | title max 100 characters (G6) and must not be blank | items | ✅ | 65 ms |
| SCH-10 | deleted items must record when they were deleted | items | ✅ | 52 ms |
| SCH-11 | archived items must belong to an archive batch | items | ✅ | 40 ms |
| SCH-12 | mode and visibility only accept the glossary values | items | ✅ | 51 ms |
| SCH-13 | need a URL or a description | product links | ✅ | 58 ms |
| SCH-14 | at most 5 positions per item (G8) | product links | ✅ | 147 ms |
| SCH-15 | a price needs a currency, and is a whole non-negative number (G16) | product links | ✅ | 76 ms |
| SCH-16 | URLs must look like http(s) links | product links | ✅ | 54 ms |
| CLM-01 | a second live claim on the same item is rejected | claims (NFR-2: at most one live claim per item) | ✅ | 88 ms |
| CLM-02 | a frozen claim (archived item) also blocks a second claim | claims (NFR-2: at most one live claim per item) | ✅ | 84 ms |
| CLM-03 | after a claim is released, someone else can claim | claims (NFR-2: at most one live claim per item) | ✅ | 117 ms |
| CLM-04 | simultaneous claims: exactly one succeeds | claims (NFR-2: at most one live claim per item) | ✅ | 155 ms |
| CLM-05 | a released claim must record when it was released | claims (NFR-2: at most one live claim per item) | ✅ | 73 ms |
| SCH-17 | deleting an item removes its links, visibility rows and all claims | permanent delete (FR-7.2, G14) | ✅ | 204 ms |
| SCH-18 | members.joined_via: required when joined, empty when pending, never changed (migration 0005) | test/schema/constraints.test.ts | ✅ | 158 ms |
| SMK-01 | all 14 tables exist | test/schema/smoke.test.ts | ✅ | 13 ms |
| UI-13 | every C- ID in the interaction maps exists in copy.ts with the same text, and vice versa | test/ui/copy.test.ts | ✅ | 3 ms |
| UI-01 | Home: a valid code opens the Join screen with the group name | browser (phone) | ✅ | 2273 ms |
| UI-02 | Home: an invalid code shows the error and keeps focus on the box | browser (phone) | ✅ | 1167 ms |
| UI-03 | /j/<code> opens Join directly; an already-joined browser goes straight in | browser (phone) | ✅ | 2575 ms |
| UI-04 | Joining as a new person lands inside the group with a welcome message | browser (phone) | ✅ | 2201 ms |
| UI-05 | Choosing a pre-added name in the dropdown joins as that person | browser (phone) | ✅ | 2128 ms |
| UI-06 | A new person typing a name already in the group is asked "Is that you?"; Yes leads to their PIN | browser (phone) | ✅ | 2999 ms |
| UI-07 | PINs that don't match are caught before sending | browser (phone) | ✅ | 2018 ms |
| UI-08 | Sign back in on a second browser by choosing your own name | browser (phone) | ✅ | 2818 ms |
| UI-09 | Wrong PIN shows the message and two help buttons; the 5th wrong PIN locks the name | browser (phone) | ✅ | 3470 ms |
| UI-10 | Request a group → waiting → approved → moved in automatically | browser (phone) | ✅ | 3338 ms |
| UI-11 | Declined request → message → 'Send a new request' | browser (phone) | ✅ | 2713 ms |
| UI-12 | 360 px wide: no sideways scrolling on any Section 1 screen | browser (phone) | ✅ | 4995 ms |
| UI-14 | Keyboard only: join with Tab and Enter; errors are announced | browser (phone) | ✅ | 2012 ms |
| UI-15 | The dropdown lists everyone in the group; joined names lead to Enter your PIN, added names to Create a PIN (round 3) | browser (phone) | ✅ | 4405 ms |
| UI-16 | PIN boxes: exactly 4, numbers visible as typed | browser (phone) | ✅ | 1878 ms |
| UI-17 | PIN hint: can't contain the PIN; "Show my hint" after choosing your name | browser (phone) | ✅ | 3799 ms |
| UI-18 | Home has no heading, intro or card title (review round 1) | browser (phone) | ✅ | 1009 ms |
| UI-19 | PIN match is checked the moment the 4th number is typed, on Join and Start a group (GR-3) | browser (phone) | ✅ | 2389 ms |
| UI-20 | Join is answered in order: dropdown first, then name (new people only), then PIN block (GR-2) | browser (phone) | ✅ | 1890 ms |
| UI-21 | Every dropdown uses the phone's own picker (GR-4) | browser (phone) | ✅ | 2270 ms |
| UI-22 | "I don't have a PIN yet" explains and switches to a new, distinguishing name (round 3) | browser (phone) | ✅ | 3337 ms |
| UI-23 | "I can't remember my PIN" shows the hint and says to ask the organiser (round 3) | browser (phone) | ✅ | 2943 ms |
| UI-24 | Dark mode: outline buttons have a visible surface and border (global flag, round 3) | browser (phone) | ✅ | 1040 ms |
| UI-01 | Home: a valid code opens the Join screen with the group name | browser (desktop) | ✅ | 2021 ms |
| UI-02 | Home: an invalid code shows the error and keeps focus on the box | browser (desktop) | ✅ | 1213 ms |
| UI-04 | Joining as a new person lands inside the group with a welcome message | browser (desktop) | ✅ | 2111 ms |
| UI-18 | Home has no heading, intro or card title (review round 1) | browser (desktop) | ✅ | 999 ms |
| REV-08 | tap an element, comment on it; the tapped button isn't pressed | browser (phone) | ✅ | 744 ms |
| REV-09 | whole-screen comments, and re-checking a resolved comment | browser (phone) | ✅ | 579 ms |
| REV-10 | no Comment button where the tool is off | browser (phone) | ✅ | 359 ms |
| REV-08 | tap an element, comment on it; the tapped button isn't pressed | browser (desktop) | ✅ | 704 ms |
| PROTO-01 | SC-01 Join from an invite link | prototype scenarios | ✅ | 2021 ms |
| PROTO-02 | SC-02 Type a group code | prototype scenarios | ✅ | 2636 ms |
| PROTO-03 | SC-03 Join under a name the organiser added | prototype scenarios | ✅ | 1836 ms |
| PROTO-04 | SC-04 Same name as someone already in the group | prototype scenarios | ✅ | 2336 ms |
| PROTO-05 | SC-05 Sign back in on a new device, using the hint | prototype scenarios | ✅ | 1650 ms |
| PROTO-06 | SC-06 Wrong PIN, then too many wrong PINs | prototype scenarios | ✅ | 3465 ms |
| PROTO-15 | SC-13 Types their name instead of choosing it | prototype scenarios | ✅ | 1335 ms |
| PROTO-09 | SC-09 Start a new group (approved) | prototype scenarios | ✅ | 3344 ms |
| PROTO-10 | SC-10 Start a new group (declined) | prototype scenarios | ✅ | 2813 ms |
| PROTO-07 | SC-07 PIN typo while joining | prototype scenarios | ✅ | 1032 ms |
| PROTO-08 | SC-08 Broken invite link | prototype scenarios | ✅ | 748 ms |
| PROTO-12 | SC-12 Too many attempts from one network | prototype scenarios | ✅ | 1165 ms |
| PROTO-00 | every scenario card uses the shared group data and opens its start screen | prototype scenarios | ✅ | 590 ms |
| PROTO-13 | "Works as expected" puts a green check on the scenario and counts it | prototype scenarios | ✅ | 154 ms |
| PROTO-14 | A global change on the Join screen appears in every scenario that shows Join, and only those | prototype scenarios | ✅ | 1474 ms |

## Run history (newest first)
<!-- history:start -->
| When | Code version | Result | Env checks | Tests |
|---|---|---|---|---|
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
