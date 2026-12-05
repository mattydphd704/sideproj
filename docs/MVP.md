# MVP: What Ships in the First Release to Prod

| | |
|---|---|
| **Status** | v1.0, defined by the TPM (2026-12-02). The reference for "is this in the MVP?". |
| **Last updated** | 2026-12-02 |
| **Meaning** | The **MVP** is everything in this document: the features and rules that must be built, tested, reviewed on dev and pass the release gate **before the first push to prod**. Anything not listed here is **post-MVP**: it can be added after prod, starting from this baseline. *(In older docs, "v1" means the same first release.)* |

**How to use it:** every requirement, decision and test that belongs to the MVP is listed below with where it's specified. When we expand after prod, new work is added to the "Post-MVP" list (and the backlog), never silently to the MVP.

---

## 1. MVP features

| # | Feature | Specified in | State |
|---|---|---|---|
| M1 | **Getting in:** Home, invite links `/j/<code>`, the Join screen (choose your name, create or enter your PIN, hint, "Is that you?", wrong-PIN help, lockout), Start a group, Waiting, Declined | Brief FR-1; UI_INTERACTION_MAPS Section 1 (GR-1 to GR-8) | ✅ Built, reviewed (R1–R3) |
| M2 | **Prod joining rule:** on prod, a new browser joins only by link or code → choosing a name → creating its own PIN; no admin-added joined members, no default PIN | Brief FR-1.12; G47; REL-10 | ✅ Enforced by the server (ADM-21) |
| M3 | **Several groups per browser**, group switcher, Invite (share the link), People | FR-1.9, FR-1.2.5, FR-1.8; T-10 to T-13; G19, G20 | ✅ Built (frame) |
| M4 | **Admin without screens:** admin protocol (plan → review → apply, audit log, admin key): approve/decline requests, create groups, add / remove people, reset PINs | FR-2.1 to FR-2.7; ADR-17; ADMIN_PROTOCOL.md | ✅ Built |
| M5 | **My list:** add and edit items ("What is it?", optional link shown everywhere, optional "Describe it"), two item types, up to 5 links, who can see each item, Really want ★, order starred → newest | FR-3; G51, G52; UI_INTERACTION_MAPS §3 | ✅ Built 2026-12-02 (on dev) |
| M6 | **Remove, Restore, Delete forever**, and what others see ("Removed by …", "No longer on …'s list"); **no automatic deletion** | FR-7.1, FR-7.2; G53, G55 | ✅ Built 2026-12-02 (on dev) |
| M7 | **Everyone:** every person's visible items, item pop-up with clickable links, **I'll get this**, someone-was-faster | FR-4, FR-5.1, FR-5.2, NFR-2; UI_INTERACTION_MAPS §4 | ✅ Built 2026-12-02 (on dev) |
| M8 | **My claims:** a section for every person with counts, collapse, still-to-buy then Bought (gliding move), "Are you sure?" with Yes/No, Updated / Got it, notes for deleted items | FR-5.3 to FR-5.8; UI_INTERACTION_MAPS §5 | ✅ Built 2026-12-02 (on dev) |
| M9 | **Fair share:** warning and one-line reminder at 5+ items and 3+ / 60%+ yours | FR-6; G45 | ✅ Built 2026-12-02 (on dev) |
| M10 | **Off-list gifts:** "Add secret item for [Name] (only visible to you)" (was "Add something not on [Name's] list" until round P5), only the giver sees it | FR-5.9; G48 | ✅ Built 2026-12-02 (on dev) |
| M11 | **Freshness:** own changes instant, latest on tab switch, others' changes within 5 seconds | FR-4.3; G50 | ✅ Built 2026-12-02 (on dev) |
| M12 | **Privacy rules enforced by the server:** owners never see claims on their items; hidden items never sent; Bought and off-list gifts only to their giver | FR-3.4, FR-3.2, NFR-5; glossary Part D; success criteria 5–6 | ✅ Tested (VIS-01 to VIS-10, VIS-08 with archive) |
| M13 | **Security and safety:** 4-digit PINs hashed with a secret key, lockout, rate limits, CSRF protection, fail-closed secrets, no personal data beyond names and items | NFR-3, NFR-4, NFR-6, NFR-7; ADR-05, ADR-17 | ✅ Built (and extended with each feature) |
| M15 | **Set-up by the creator:** the group code is shown when asking for a group ("waiting for approval" until approved); the creator adds names and shares the link | UI_INTERACTION_MAPS §7.1–7.2 (TPM, 2026-12-02) | ✅ Built (on dev) |
| M16 | **Sign out and forgotten PIN:** sign out on this device; set a new PIN on a signed-in device; ask the admin for a reset, usable only by the asking device | §7.3–7.4, B-023, S-2 | ✅ Built (on dev) |
| M14 | **Phone-first, accessible layout**, light and dark mode, no sideways scroll at 360 px | NFR-1; GR rules; UI_TASK_MAP §1 | ✅ / 🔨 with each screen |

**Dev-only, never part of prod** (needed to build the MVP, switched off or refused on prod): the Comment tool and review flow (DEV_REVIEW.md), the preview screens and sample data, adding people already joined and the default PIN (G41, G42), and the admin error details (BUG-008).

## 2. How the MVP is accepted
- **Build loop for each MVP feature:** final maps (UI_INTERACTION_MAPS) → TPM approval → build with tests → prototype scenarios → dev, reviewed with the Comment button.
- **Release gate:** TEST_PLAN §2.17, REL-01 to REL-11, where **REL-11** is "every MVP feature in §1 is ✅ and every open question in §3 is decided".
- **Success criteria:** brief §9.

## 3. Open questions: in the MVP or after?
These were in the original brief but haven't been decided for the MVP yet. Each needs a TPM decision before prod (REL-11). **Tracked in the backlog as B-021 to B-026.**
| # | Item | Recommendation |
|---|---|---|
| MVP-Q1 (B-021) — **after the MVP** (TPM, 2026-12-02) | **Archive and restore** a group's lists, and **Re-add** from Last season (FR-2.8, FR-7.3, FR-7.4; Section 4) | **After the MVP.** It's a once-a-season clean-up between holidays; the first season works without it. |
| MVP-Q2 (B-022) — **after the MVP** | **Auto-fill** of name, price and picture from links (FR-3.1b, PR-002; needs AR-03) | **After the MVP.** Links work without it; the picture spot shows a placeholder. |
| MVP-Q3 (B-023) — **split: Sign out and an in-app PIN-reset request in the MVP; Change my PIN after** | **Change my PIN** (PR-004) and **Sign out / switch person** (PR-006) | **In the MVP:** on prod everyone creates their own PIN, but people need a way to change it and to sign out of a shared device. |
| MVP-Q4 (B-024) — **after the MVP** | **Extra protection for 4-digit PINs** (G30: lock a name after 3 lockouts in a day until the organiser resets it) | **In the MVP:** it's a prod security safeguard. |
| MVP-Q5 (B-025) — **decided: replaced by the §7 set-up changes (M15)** | Small Getting-in points G31 ("Already here" line) and G32 (pre-choose "No, I'm new here" in an empty group) | **In the MVP as currently built** unless the TPM wants changes. |
| MVP-Q6 (B-026) — **after the MVP** | Testing as others without real names (PR-005) | **After the MVP:** test-only; prod refuses the shortcuts (G47). |

## 4. Post-MVP (after the first push to prod)
Starting points, all kept in BACKLOG.md and PR_TRACKER.md:
| Item | Where |
|---|---|
| Purchase details after Bought | B-018 (PR-009) |
| Item photos (needs R2, AR-10) | B-019 (PR-010) |
| Typing a price | B-020 |
| Admin screens (with Cloudflare Access) | B-017 |
| Group expiry and data clean-up | B-010 (G55) |
| Live updates without the 5-second check | B-005 |
| Partial claims | PR-001 |
| Fair-share tuning | PR-003 |
| Per-group admins, group ideas, code rotation, renaming groups, notifications and the rest | BACKLOG.md |
| Plus MVP-Q1, Q2 and Q6 if they're confirmed as after the MVP | §3 |
