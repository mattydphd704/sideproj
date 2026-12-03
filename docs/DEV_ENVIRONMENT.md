# Dev Environment

| | |
|---|---|
| **Dev app** | **https://giftlist-dev.mcjdonovan.workers.dev** |
| **Status** | Live since 2026-11-21 (AR-01 approved by the TPM). **Test data cleared 2026-11-21 at the TPM's request:** the database is empty (schema and migrations kept). |
| **Scope** | Section 1, Getting in: Home, Join (one way in: choose your name, PIN, "Is that you?", wrong-PIN help, hint), Start a group, Waiting, Declined, plus the temporary "inside the group" screen |
| **Cloudflare** | Worker `giftlist-dev`, D1 database `giftlist-dev`, account owned by the TPM, Free plan (ADR-02) |
| **Branch deployed** | `claude/beautiful-brown-z7s8tq` (Section 1 + admin protocol, ADR-17) |
| **Real data on dev (G38)** | From 2026-12-01 the dev database holds the **TPM's real list and group**, entered by the TPM as an end user. Rules: (1) real data lives **only in the dev database**: never in the repo, test fixtures, screenshots, the prototype, docs, commit messages or logs; automated tests keep synthetic data; (2) **nothing that wipes or rewrites dev data** (clearing tables, re-seeding, which also rotates `PIN_PEPPER` and breaks every PIN) without the TPM's explicit go-ahead; migrations must be additive and keep existing rows; (3) export the dev database before every migration or risky deploy (D1 Time Travel keeps 7 days on Free as a fallback); (4) the engineer reads real rows only when the task needs it, and every admin change still goes plan → review → apply; (5) only people the TPM chooses are invited. **Updated by G41:** during test the TPM may sign in as family members with the default PIN to check what they see; before beta, everything done in their names is undone and their PINs are reset (TEST_PLAN §2.16a, BETA-01 to BETA-03). Beta participants' data is real data under these same rules. |
| **Preview screens** | Inside a group, Sections 2–4 run on sample data kept in each browser only (UI_INTERACTION_MAPS §2.0); nothing is saved to the server. **Reset preview** reloads the samples. |
| **Prod rule (G47)** | Dev allows the test/beta shortcuts (adding people already joined, a default PIN). On prod the server refuses the first, and the second isn't allowed: everyone joins with the link, their name and their own PIN (FR-1.12). |
| **Admin** | Admin protocol on `/api/admin/*` (`ADMIN_PROTOCOL.md`). **On since 2026-12-01:** the TPM set the dev admin key (AR-09). |

## Synthetic test data (Smith Family): not used on dev any more
Since 2026-12-01 dev holds the TPM's real data (G38), so the Smith Family set below is **not** re-seeded there. It stays the data set for the prototype and automated tests (GR-8). Re-seeding dev would also rotate `PIN_PEPPER` and break every real PIN, so the steps below need the TPM's explicit go-ahead.

Group **Smith Family**, code **`SMTH-2345`**. Invite link once seeded: https://giftlist-dev.mcjdonovan.workers.dev/j/SMTH-2345

| Member | State | PIN | Hint |
|---|---|---|---|
| Sam | Signed in before | 1234 | the old house number |
| Alex | Signed in before | 1234 | none |
| Jo | Signed in before | 2580 | the garden gate |
| Grandma | Added by the organiser, not signed in yet | (you create it) | |
| Uncle Ray | Added by the organiser, not signed in yet | (you create it) | |



## How to seed synthetic data (engineer; only with the TPM's go-ahead, never over real data)
The dev `PIN_PEPPER` secret was never stored outside Cloudflare, so re-seeding **rotates it**. That's fine in dev, but it invalidates any PINs created in dev since the last seed.

```bash
umask 077 && node -e "process.stdout.write(require('crypto').randomBytes(32).toString('base64url'))" > /tmp/dev-pepper
```

```bash
node scripts/dev-seed.mjs /tmp/dev-pepper /tmp/dev-seed.sql
```

```bash
npx wrangler d1 execute DB --config wrangler.dev.jsonc --remote --file /tmp/dev-seed.sql
```

```bash
npx wrangler secret put PIN_PEPPER --config wrangler.dev.jsonc < /tmp/dev-pepper
```

```bash
rm -f /tmp/dev-pepper /tmp/dev-seed.sql
```

The Cloudflare commands need `CLOUDFLARE_API_TOKEN` (any placeholder in this cloud environment, where the proxy adds the real token) and `CLOUDFLARE_ACCOUNT_ID`.

**To clear the data (destroys the TPM's real data; only on the TPM's explicit request, after an export):** delete the rows from every table, leaving the schema. The statement used on 2026-11-21 was: `UPDATE group_requests SET group_id = NULL; UPDATE groups SET request_id = NULL; DELETE FROM tombstones; DELETE FROM claims; DELETE FROM product_links; DELETE FROM item_visibility; DELETE FROM archive_batch_items; DELETE FROM items; DELETE FROM archive_batches; DELETE FROM member_tokens; DELETE FROM members; DELETE FROM groups; DELETE FROM group_requests; DELETE FROM rate_limits;`

**Cloudflare throttling:** after many database calls in a short time, Cloudflare answers with code 971 ("Please wait"). Wait about 30 seconds and retry.

## What works differently from the prototype
- It's the **real** server and database. What you do persists, and other browsers see it.
- **Locking really locks.** 5 wrong PINs lock that name for 15 minutes. Ten failed attempts from your network in 15 minutes block further attempts for a while. Ask the engineer to clear it if it gets in the way of testing.
- **Approving "Start a new group" requests:** tell the engineer in the Claude session. They plan the approval with the admin protocol, show you the plan, and apply it when you say so. Then tap "Check now", or wait up to 30 seconds. (`scripts/dev-requests.mjs` is retired, ADR-17.)
- **The "inside the group" screen** is still the placeholder (backlog B-016).

## Admin key for dev (TPM, once; AR-09) — set 2026-12-01
The engineer never sees this key. It must be **at least 32 characters**, or the admin endpoints stay off. You set it in two places:
1. **Make a key:** on a Mac, run `openssl rand -hex 24` in Terminal (48 characters); or use a password manager's generator, 40+ characters, letters and numbers.
2. **On the Worker:** https://dash.cloudflare.com/?to=/:account/workers-and-pages → `giftlist-dev` → **Settings** tab → Variables and Secrets → Add (or the pencil on `ADMIN_KEY` to replace it) → type **Secret**, name **`ADMIN_KEY`**, value: the key → **Deploy** (not "Save version").
3. **On the cloud environment:** the engineer opens the secure credential form for host `giftlist-dev.mcjdonovan.workers.dev`, header **`X-Admin-Key`**, no prefix. Paste the same key there. The session's proxy then adds it to the engineer's requests to dev. It shows as "Gift Lists dev admin key" under Network secrets in the environment's settings.

To rotate it, repeat steps 1–3 with a new key. To switch admin off on dev, delete the `ADMIN_KEY` secret (every admin call then answers 503).

## How it's deployed (engineer)
- `npm run deploy:dev`: builds the web app, embeds it in the Worker (ADR-16) and deploys with `wrangler.dev.jsonc`.
- Migrations: `npx wrangler d1 migrations apply DB --config wrangler.dev.jsonc --remote`.
- The secrets `PIN_PEPPER` and `ADMIN_KEY` are set only as Cloudflare secrets, never stored in the repo.
- Admin work: `npm run admin -- <command>` (dev is the default; see `ADMIN_PROTOCOL.md` §8).
- Credentials: a Cloudflare API token saved on the `sideproj` cloud environment (Workers + D1), injected by the session's network proxy. It's never in the repo or the chat.
- Preview URLs are off, so the only address is the one above.

## Checks run on the live app (2026-11-21)
| ID | Check | Result |
|---|---|---|
| DEV-01 | Migrations 0001 and 0002 apply to the remote D1 | ✅ |
| DEV-02 | Foreign keys enforced on real D1 | ✅ |
| DEV-03 | Health (`env: dev`), `/j/SMTH-2345` serves the app, unknown API returns a JSON 404, cross-site POST blocked (403) | ✅ |
| DEV-05 (part) | Phone browser: SC-01 join as a new person, then reload remembers them; SC-05 sign back in as Jo with the hint; SC-13 "Is that you?" → PIN; wrong-code message; 360 px no sideways scroll; dark-mode button visible; no page errors | ✅ |
| DEV-08 | Group request → engineer approves → browser moved into the new group (via API) | ✅ |

Test traces (a "Dev Check" member, a probe group, sign-ins) were removed afterwards.

## Admin protocol deploy (2026-11-21, commit `349cff1`)
| ID | Check | Result |
|---|---|---|
| DEV-01 | Migration 0003 (`admin_changes`) applies to the remote D1 | ✅ |
| DEV-03 | Health check still `{"ok":true,"env":"dev"}`; `/j/<code>` still serves the app | ✅ |
| DEV-04 (part) | With no `ADMIN_KEY` set, every admin endpoint answers 503 `admin_disabled` (fail closed) | ✅ |
| DEV-04 (rest) | **2026-12-01, with the key:** read endpoints; plan → apply (test group with 2 people); a person joins between plan and apply → `plan_stale`, nothing applied; applying the first change set again → replayed, no second group; 160 read calls in a row all 200 | ✅ |
| DEV-04 (not testable from the session) | Wrong key → 401 on dev: this session's proxy replaces any `X-Admin-Key` it sends with the saved key. Covered locally by ADM-01. | — |

Found during this check: a burst of 500s on admin reads (BUG-008). Admin-only error details were added for dev, and the burst didn't recur. The test group, its people, devices, audit rows and rate-limit counters were removed afterwards; the dev database is empty again.

## Comment tool deploy (2026-12-01, commit `a78a038`)
| Check | Result |
|---|---|
| Dev database exported before the migration (kept outside the repo, G38) | ✅ |
| Migration 0004 (`review_comments`) applies to the remote D1 | ✅ |
| `REVIEW_TOOL = "on"` live; `/api/review/config` answers `enabled` | ✅ |
| Send, list (mine and admin), delete a comment on the live app; nothing left behind | ✅ |
| Phone-size browser on the live app: Comment button shows and opens; no sideways scroll; no page errors | ✅ |

## Brand theme deploy (2026-12-02, commit `a6455f0`, G57)
| Check | Result |
|---|---|
| Dev database exported before the deploy (kept outside the repo, G38): 1 group, 8 people, 16 review comments | ✅ |
| No migrations pending (`wrangler d1 migrations list --remote`); real data untouched | ✅ |
| Deployed version `83b042ad-fafd-41a5-81cf-3206cfa85b63`; `/api/health` answers ok | ✅ |
| Live Home in light and dark: teal wordmark and Continue button, Fraunces font served by the Worker (200, `font/woff2`), Comment button present, no sideways scroll at 390 px, no page errors | ✅ |
| Checked without signing in, so no real rows were read | ✅ |

## Review round P4 deploy (2026-12-02, commit `9c745f3`)
| Check | Result |
|---|---|
| Dev database exported before the deploy (outside the repo, G38); no migrations pending | ✅ |
| Deployed version `46e64c92-7e11-4026-847f-6bed0ce9af85`; `/api/health` ok; live stylesheet has the item-block edge and teal left bar | ✅ |
| Comments P4-1 to P4-3 resolved through the admin protocol (change set `2026-12-02-p4-comments`, plan reviewed and approved by the TPM, then applied); now waiting for the TPM's re-check | ✅ |

## Review round P4 second pass (2026-12-02, commit `9343e7e`)
| Check | Result |
|---|---|
| Dev database exported first; no migrations pending | ✅ |
| Deployed version `349d5b3e-d349-4baf-b372-a20f7a167e92`; `/api/health` ok | ✅ |
| Comments P4-3 (reverted) and P4-4 (Last season hidden) resolved with change set `2026-12-02-p4b-comments`, approved by the TPM; waiting for re-check | ✅ |

## Test data cleared (2026-12-02, TPM request)
| Check | Result |
|---|---|
| Dev database exported first (outside the repo, G38) | ✅ |
| 7 test people removed from Christmas List BETA (change set `2026-12-02-clear-test-people`, plan approved by the TPM); each had 0 items, claims and devices; only Matt D remains | ✅ |
| Preview sample lists switched off in the dev build (GRP-08); deployed version `ee5d5cac-7e7e-4e60-88f7-1b2cd173bec9`, `/api/health` ok | ✅ |
| Review comments kept (2 waiting for the TPM's re-check, 18 confirmed); to be cleared only once all are confirmed and the TPM asks | — |

## MVP lists deploy (2026-12-02, commit `92ca545`)
| Check | Result |
|---|---|
| Dev database exported before the migration (outside the repo, G38) | ✅ |
| Migration 0006 (`items.private_for_member_id`) applied to the remote D1; existing rows untouched | ✅ |
| Deployed version `9cb0123c-6ed2-4f00-9ae8-734bf18374e8`; `/api/health` ok; Christmas List BETA intact (Matt D) | ✅ |
| List endpoints answer 404 without the group's cookie (no data to strangers) | ✅ |
| Real use with the TPM's own group: left to the TPM (no test rows written into real data, G38) | ⏳ |

## prod-push1 additions deploy (2026-12-02, commit `e4cf52e`, UI_INTERACTION_MAPS §7)
| Check | Result |
|---|---|
| Dev database exported before the migrations (outside the repo, G38) | ✅ |
| Migrations 0007 (`group_requests.reserved_group_code`) and 0008 (`pin_reset_requests`) applied to the remote D1; existing rows untouched | ✅ |
| Deployed version `2c63f495-c3a3-4977-8324-41e579be9709`; `/api/health` ok; Christmas List BETA intact | ✅ |
| `npm run admin -- requests` lists group requests and PIN-reset requests (none waiting) | ✅ |

## BUG-013 fix deploy (2026-12-02, no migration)
| Check | Result |
|---|---|
| Dev database exported first (outside the repo, G38) | ✅ |
| Deployed version `494e27ef-e12f-4511-aa13-bdc6271abd0f`; `/api/health` ok | ✅ |
| `npm run verify` PASS on the commit (incl. UI-37) | ✅ |

## BUG-014 fix deploy (2026-12-03, no migration)
| Check | Result |
|---|---|
| Dev database exported first (outside the repo, G38) | ✅ |
| Deployed version `a885713c-3644-4164-acc0-f1f9d188a22e`; `/api/health` ok | ✅ |
| `npm run verify` PASS on the commit (incl. UI-38) | ✅ |

## Test group on dev (2026-12-03, TPM approved change set dev-20261203-testgroup-1)
A separate group, **Test Family (dev)**, holds only made-up people and items, so fixes can be checked on dev without touching the TPM's real group (G38). Its code and link are given to the TPM in chat, not written here.
| | |
|---|---|
| People | Alex Test, Jo Test, Sam Test (made up; test PIN `2468`, dev only, G41) |
| Items | 4–5 each, some with links, some starred, some "something like this"; Sam Test is getting Jo Test's Candle set |
| How it was filled | `NODE_USE_ENV_PROXY=1 node scripts/seed-dev-test.mjs <code>` (dev host only; joins each person through the normal app and adds the items) |
| The TPM joins as | a new name of their choice (e.g. "Matt (test)") from the invite link |
| Removing it later | an approved admin change set (`member.remove` for each, or archive once B-0xx exists); never by clearing tables |

## Restore procedure (REL-05, tested 2026-12-02)
A `wrangler d1 export` file can't be replayed as-is into an empty database: it inserts each table's rows right after creating that table, so `groups` rows arrive before `group_requests` exists. Restore in two steps:
1. Create the target database from our migrations: `npx wrangler d1 migrations apply <DB> [--local|--remote] --config <config>`.
2. Load the data only: `node scripts/restore-data.mjs <export.sql> restore-data.sql`, then `npx wrangler d1 execute <DB> [--local|--remote] --file restore-data.sql --config <config>` (foreign keys deferred to the end; the target keeps its own migration record).

| Check (2026-12-02, dev export before migration 0007, into a scratch local database) | Result |
|---|---|
| Rows restored per table equal the export (groups 1, members 8, member_tokens 1, group_requests 1, review_comments 20, admin_changes 11, rate_limits 4) | ✅ |
| Nothing written to dev or prod | ✅ |
If the export is older than the current migrations, restore into a database at that export's migration level, then apply the newer migrations. Cloudflare D1 Time Travel (7 days on Free, 30 on Paid) is the first choice for an in-place rollback.
