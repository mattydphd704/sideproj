// My list, Everyone and My claims for real (UI_INTERACTION_MAPS §3–§6; MVP M5–M12).
// Privacy is enforced HERE, in what each response contains (glossary Part D, NFR-5):
//  - an owner never receives anything about claims on their own items (FR-3.4, VIS-01);
//  - an item shared with "only these people" is never sent to anyone else, not even as a count (VIS-02);
//  - Bought and off-list gifts are sent only to the giver (FR-5.5, FR-5.9);
//  - who an item is shared with is sent only to its owner (VIS-09).
import { Hono, type Context } from "hono";
import { getCookie } from "hono/cookie";
import type { Env } from "../env";
import { ApiError, Errors } from "../lib/errors";
import { newId, sha256Hex } from "../lib/crypto";
import * as v from "../lib/validate";
import { fairShareHolds, fieldError, links, mode, notes, title } from "../lib/items";
import { memberCookieName } from "../auth/session";
import { bumpGroupVersion } from "../services/groups";

export const lists = new Hono<{ Bindings: Env }>();
type C = Context<{ Bindings: Env }>;

const notFound = () => new ApiError(404, "not_found", "Not found.");

// ---------- who is asking ----------

type Me = { memberId: string; groupId: string; displayName: string };

/** The member this browser is in the given group, from its m_<groupId> cookie only. 404 when not a member. */
async function memberOf(c: C, groupId: string): Promise<Me> {
  const token = getCookie(c, memberCookieName(groupId));
  if (!token) throw notFound();
  const row = await c.env.DB.prepare(
    `SELECT m.id AS memberId, m.group_id AS groupId, m.display_name AS displayName
     FROM member_tokens t JOIN members m ON m.id = t.member_id
     WHERE t.token_hash = ? AND t.revoked_at IS NULL AND m.status = 'joined' AND m.group_id = ?`,
  ).bind(await sha256Hex(token), groupId).first<Me>();
  if (!row) throw notFound();
  return row;
}

type ItemRow = {
  id: string; group_id: string; owner_member_id: string; title: string; mode: string; notes: string | null;
  visibility: string; starred: number; status: string; deleted_at: number | null; created_at: number;
  content_updated_at: number; private_for_member_id: string | null;
};

/** An item and the caller's membership in its group. Missing, or in a group the caller isn't in: 404. */
async function itemAndMe(c: C, itemId: string) {
  const it = await c.env.DB.prepare("SELECT * FROM items WHERE id = ? AND status <> 'archived'").bind(itemId).first<ItemRow>();
  if (!it) throw notFound();
  const me = await memberOf(c, it.group_id);
  return { it, me };
}

/** Can this member see this item? Owners always (except off-list gifts for them); otherwise per visibility. */
async function canSee(db: D1Database, it: ItemRow, memberId: string) {
  if (it.private_for_member_id) return it.private_for_member_id === memberId;
  if (it.owner_member_id === memberId) return true;
  if (it.visibility === "everyone") return true;
  return !!(await db.prepare("SELECT 1 FROM item_visibility WHERE item_id = ? AND member_id = ?").bind(it.id, memberId).first());
}

// ---------- input checks: lib/items.ts (shared with the prototype) ----------

async function visibility(db: D1Database, groupId: string, ownerId: string, raw: unknown, rawTo: unknown) {
  if (raw === undefined || raw === "everyone") return { visibility: "everyone" as const, to: [] as string[] };
  if (raw !== "some") throw Errors.validation("Who can see this wasn't in the expected format.");
  const ids = Array.isArray(rawTo) ? [...new Set(rawTo.filter((x): x is string => typeof x === "string"))] : [];
  if (!ids.length) throw fieldError("visibleTo", "Choose at least one person.");
  for (const id of ids) {
    const m = await db.prepare("SELECT display_name, status FROM members WHERE id = ? AND group_id = ?").bind(id, groupId).first<{ display_name: string; status: string }>();
    if (!m || m.status !== "joined" || id === ownerId) {
      throw fieldError("visibleTo", m ? `${m.display_name} can't be chosen any more. Pick someone else.` : "Someone you chose can't be chosen any more. Pick someone else.");
    }
  }
  return { visibility: "some" as const, to: ids };
}

// ---------- shaping ----------

type Shaped = {
  id: string; title: string; mode: "exact" | "choice"; links: string[]; notes: string | null; starred: boolean;
  createdAt: number; updatedAt: number;
};
const order = <T extends { starred: boolean; createdAt: number }>(a: T, b: T) =>
  Number(b.starred) - Number(a.starred) || b.createdAt - a.createdAt; // G52

async function linksFor(db: D1Database, ids: string[]) {
  const out = new Map<string, string[]>();
  if (!ids.length) return out;
  for (let i = 0; i < ids.length; i += 90) {
    const part = ids.slice(i, i + 90);
    const { results } = await db.prepare(
      `SELECT item_id, url FROM product_links WHERE item_id IN (${part.map(() => "?").join(",")}) AND url IS NOT NULL ORDER BY position`,
    ).bind(...part).all<{ item_id: string; url: string }>();
    for (const r of results) out.set(r.item_id, [...(out.get(r.item_id) ?? []), r.url]);
  }
  return out;
}
const shape = (it: ItemRow, l: Map<string, string[]>): Shaped => ({
  id: it.id, title: it.title, mode: it.mode === "givers_choice" ? "choice" : "exact", links: l.get(it.id) ?? [],
  notes: it.notes, starred: it.starred === 1, createdAt: it.created_at, updatedAt: it.content_updated_at,
});

// ---------- freshness (G50, ADR-07) ----------

/** "Anything changed?" One statement: membership and the group's version together (DSH-03). */
lists.get("/api/groups/:gid/version", async (c) => {
  const groupId = c.req.param("gid");
  const token = getCookie(c, memberCookieName(groupId));
  if (!token) throw notFound();
  const row = await c.env.DB.prepare(
    `SELECT g.version AS version FROM member_tokens t JOIN members m ON m.id = t.member_id JOIN groups g ON g.id = m.group_id
     WHERE t.token_hash = ? AND t.revoked_at IS NULL AND m.status = 'joined' AND g.id = ?`,
  ).bind(await sha256Hex(token), groupId).first<{ version: number }>();
  if (!row) throw notFound();
  return c.json({ version: row.version });
});

const version = async (db: D1Database, groupId: string) =>
  (await db.prepare("SELECT version FROM groups WHERE id = ?").bind(groupId).first<{ version: number }>())!.version;

// ---------- My list (§3) ----------

lists.get("/api/groups/:gid/my-items", async (c) => {
  const me = await memberOf(c, c.req.param("gid"));
  const db = c.env.DB;
  const { results } = await db.prepare(
    "SELECT * FROM items WHERE owner_member_id = ? AND private_for_member_id IS NULL AND status IN ('active','deleted')",
  ).bind(me.memberId).all<ItemRow>();
  const l = await linksFor(db, results.map((r) => r.id));
  const vis = new Map<string, string[]>();
  for (const r of results.filter((x) => x.visibility === "specific_members")) {
    const { results: who } = await db.prepare(
      `SELECT v.member_id AS id, m.status FROM item_visibility v JOIN members m ON m.id = v.member_id WHERE v.item_id = ?`,
    ).bind(r.id).all<{ id: string; status: string }>();
    vis.set(r.id, who.filter((w) => w.status === "joined").map((w) => w.id));
  }
  const mine = (r: ItemRow) => {
    const to = vis.get(r.id) ?? [];
    return {
      ...shape(r, l), visibility: r.visibility === "everyone" ? "everyone" : "some", visibleTo: to,
      nobodyElse: r.visibility === "specific_members" && to.length === 0, // G13
      removedAt: r.status === "deleted" ? r.deleted_at : null,
    };
  };
  return c.json({
    version: await version(db, me.groupId),
    items: results.filter((r) => r.status === "active").map(mine).sort(order),
    removed: results.filter((r) => r.status === "deleted").map(mine).sort((a, b) => (b.removedAt ?? 0) - (a.removedAt ?? 0)),
  });
});

lists.post("/api/groups/:gid/items", async (c) => {
  const me = await memberOf(c, c.req.param("gid"));
  const db = c.env.DB;
  const b = await v.jsonBody(c.req.raw);
  const m = mode(b.mode);
  const t = title(b.title);
  const l = links(b.links, m);
  const n = notes(b.notes);
  const vis = await visibility(db, me.groupId, me.memberId, b.visibility, b.visibleTo);
  const now = Date.now();
  const id = newId();
  await db.batch([
    db.prepare(
      `INSERT INTO items (id, group_id, owner_member_id, title, mode, notes, visibility, starred, created_at, content_updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(id, me.groupId, me.memberId, t, m === "exact" ? "exact_product" : "givers_choice", n,
      vis.visibility === "everyone" ? "everyone" : "specific_members", b.starred === true ? 1 : 0, now, now),
    ...l.map((u, i) => db.prepare("INSERT INTO product_links (id, item_id, position, url, created_at) VALUES (?, ?, ?, ?, ?)").bind(newId(), id, i + 1, u, now)),
    ...vis.to.map((mid) => db.prepare("INSERT INTO item_visibility (item_id, member_id) VALUES (?, ?)").bind(id, mid)),
    bumpGroupVersion(db, me.groupId),
  ]);
  return c.json({ item: { id } }, 201);
});

/** Edit (all fields) or just star / unstar. Only the owner; anyone else gets 404 (ITM-08). */
lists.patch("/api/items/:id", async (c) => {
  const { it, me } = await itemAndMe(c, c.req.param("id"));
  if (it.owner_member_id !== me.memberId || it.private_for_member_id) throw notFound();
  const db = c.env.DB;
  const b = await v.jsonBody(c.req.raw);
  const keys = Object.keys(b).filter((k) => k !== "expectedUpdatedAt");
  if (keys.length === 1 && keys[0] === "starred") {
    if (typeof b.starred !== "boolean") throw Errors.validation("Star wasn't in the expected format.");
    await db.batch([db.prepare("UPDATE items SET starred = ? WHERE id = ?").bind(b.starred ? 1 : 0, it.id), bumpGroupVersion(db, it.group_id)]);
    return c.json({ ok: true });
  }
  if (typeof b.expectedUpdatedAt === "number" && b.expectedUpdatedAt !== it.content_updated_at) {
    throw new ApiError(409, "item_changed", "This item was changed somewhere else. Here's the latest version.");
  }
  if (it.status !== "active") throw new ApiError(409, "not_on_list", "This item isn't on your list.");
  const m = mode(b.mode);
  const t = title(b.title);
  const l = links(b.links, m);
  const n = notes(b.notes);
  const vis = await visibility(db, it.group_id, me.memberId, b.visibility, b.visibleTo);
  const now = Math.max(Date.now(), it.content_updated_at + 1);
  await db.batch([
    db.prepare(
      "UPDATE items SET title = ?, mode = ?, notes = ?, visibility = ?, starred = ?, content_updated_at = ? WHERE id = ?",
    ).bind(t, m === "exact" ? "exact_product" : "givers_choice", n, vis.visibility === "everyone" ? "everyone" : "specific_members",
      typeof b.starred === "boolean" ? (b.starred ? 1 : 0) : it.starred, now, it.id),
    db.prepare("DELETE FROM product_links WHERE item_id = ?").bind(it.id),
    ...l.map((u, i) => db.prepare("INSERT INTO product_links (id, item_id, position, url, created_at) VALUES (?, ?, ?, ?, ?)").bind(newId(), it.id, i + 1, u, now)),
    db.prepare("DELETE FROM item_visibility WHERE item_id = ?").bind(it.id),
    ...vis.to.map((mid) => db.prepare("INSERT INTO item_visibility (item_id, member_id) VALUES (?, ?)").bind(it.id, mid)),
    bumpGroupVersion(db, it.group_id),
  ]);
  return c.json({ ok: true, updatedAt: now });
});

/** Remove: moves to Removed; claims stay (FR-7.1). Kept until restored or deleted forever (G55). */
lists.post("/api/items/:id/remove", async (c) => {
  const { it, me } = await itemAndMe(c, c.req.param("id"));
  if (it.owner_member_id !== me.memberId || it.private_for_member_id) throw notFound();
  if (it.status !== "active") throw new ApiError(409, "not_on_list", "This item isn't on your list.");
  const db = c.env.DB;
  await db.batch([db.prepare("UPDATE items SET status = 'deleted', deleted_at = ? WHERE id = ?").bind(Date.now(), it.id), bumpGroupVersion(db, it.group_id)]);
  return c.json({ ok: true });
});

lists.post("/api/items/:id/restore", async (c) => {
  const { it, me } = await itemAndMe(c, c.req.param("id"));
  if (it.owner_member_id !== me.memberId || it.private_for_member_id) throw notFound();
  if (it.status !== "deleted") throw new ApiError(409, "not_removed", "This item isn't in Removed.");
  const db = c.env.DB;
  await db.batch([db.prepare("UPDATE items SET status = 'active', deleted_at = NULL WHERE id = ?").bind(it.id), bumpGroupVersion(db, it.group_id)]);
  return c.json({ ok: true });
});

/** Delete forever: only from Removed. Anyone getting it keeps a "No longer on [Name's] list" note (FR-7.2, G53). */
lists.delete("/api/items/:id", async (c) => {
  const { it, me } = await itemAndMe(c, c.req.param("id"));
  if (it.owner_member_id !== me.memberId || it.private_for_member_id) throw notFound();
  if (it.status !== "deleted") throw new ApiError(409, "not_removed", "Remove it first.");
  const db = c.env.DB;
  const now = Date.now();
  const { results: live } = await db.prepare(
    "SELECT claimer_member_id, purchased FROM claims WHERE item_id = ? AND status IN ('active','frozen')",
  ).bind(it.id).all<{ claimer_member_id: string; purchased: number }>();
  await db.batch([
    ...live.map((x) => db.prepare(
      `INSERT INTO tombstones (id, claimer_member_id, group_id, recipient_name_snapshot, item_title_snapshot, was_purchased, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    ).bind(newId(), x.claimer_member_id, it.group_id, me.displayName, it.title, x.purchased, now)),
    db.prepare("DELETE FROM items WHERE id = ?").bind(it.id), // links, visibility and claims go with it
    bumpGroupVersion(db, it.group_id),
  ]);
  return c.json({ ok: true });
});

// ---------- Everyone (§4) ----------

type Member = { id: string; display_name: string };
const othersInGroup = async (db: D1Database, me: Me) =>
  (await db.prepare(
    "SELECT id, display_name FROM members WHERE group_id = ? AND status = 'joined' AND id <> ? ORDER BY display_name_norm",
  ).bind(me.groupId, me.memberId).all<Member>()).results;

/** Items of other people this member may see (current and removed, never archived), plus their own off-list gifts. */
async function visibleItems(db: D1Database, me: Me) {
  return (await db.prepare(
    `SELECT i.* FROM items i
     WHERE i.group_id = ? AND i.owner_member_id <> ? AND i.status IN ('active','deleted')
       AND ( (i.private_for_member_id IS NULL AND (i.visibility = 'everyone'
              OR EXISTS (SELECT 1 FROM item_visibility v WHERE v.item_id = i.id AND v.member_id = ?)))
          OR i.private_for_member_id = ? )`,
  ).bind(me.groupId, me.memberId, me.memberId, me.memberId).all<ItemRow>()).results;
}

lists.get("/api/groups/:gid/everyone", async (c) => {
  const me = await memberOf(c, c.req.param("gid"));
  const db = c.env.DB;
  const people = await othersInGroup(db, me);
  const items = await visibleItems(db, me);
  const l = await linksFor(db, items.map((i) => i.id));
  const claims = new Map<string, { claimer: string; name: string }>();
  for (let i = 0; i < items.length; i += 90) {
    const part = items.slice(i, i + 90).map((x) => x.id);
    if (!part.length) break;
    const { results } = await db.prepare(
      `SELECT c.item_id, c.claimer_member_id AS claimer, m.display_name AS name FROM claims c JOIN members m ON m.id = c.claimer_member_id
       WHERE c.status IN ('active','frozen') AND c.item_id IN (${part.map(() => "?").join(",")})`,
    ).bind(...part).all<{ item_id: string; claimer: string; name: string }>();
    for (const r of results) claims.set(r.item_id, r);
  }
  return c.json({
    version: await version(db, me.groupId),
    people: people.map((p) => ({
      id: p.id, displayName: p.display_name,
      items: items.filter((i) => i.owner_member_id === p.id).map((i) => {
        const cl = claims.get(i.id);
        const state = i.status === "deleted" ? { state: "removed" as const }
          : !cl ? { state: "available" as const }
          : cl.claimer === me.memberId ? { state: "mine" as const }
          : { state: "taken" as const, by: cl.name };
        return { ...shape(i, l), offList: !!i.private_for_member_id, ...state };
      }).sort(order),
    })),
  });
});

// ---------- claims ----------

/** "I'll get this", with the fair-share check (G45). 404 for hidden, own or missing items alike (CLM-07/08). */
lists.post("/api/items/:id/claim", async (c) => {
  const { it, me } = await itemAndMe(c, c.req.param("id"));
  const db = c.env.DB;
  if (it.owner_member_id === me.memberId || it.private_for_member_id || !(await canSee(db, it, me.memberId))) throw notFound();
  if (it.status !== "active") throw new ApiError(409, "item_removed", "This item was removed from the list.");
  const taken = await db.prepare(
    "SELECT m.display_name AS name FROM claims c JOIN members m ON m.id = c.claimer_member_id WHERE c.item_id = ? AND c.status IN ('active','frozen')",
  ).bind(it.id).first<{ name: string }>();
  if (taken) throw Object.assign(new ApiError(409, "already_claimed", "Someone just said they'll get this."), { by: taken.name });
  const b = await v.jsonBody(c.req.raw).catch(() => ({} as Record<string, unknown>));
  const fs = await fairShare(db, me.memberId, it.owner_member_id);
  const over = fairShareHolds(fs.mine + 1, fs.total);
  if (over && b.acknowledgeFairShare !== true) {
    throw Object.assign(new ApiError(409, "fair_share_warning", "Leave some for others?"), { mine: fs.mine + 1, total: fs.total });
  }
  const now = Date.now();
  try {
    await db.batch([
      db.prepare(
        `INSERT INTO claims (id, item_id, claimer_member_id, fair_share_override, claimed_at, last_seen_item_version_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      ).bind(newId(), it.id, me.memberId, over ? 1 : 0, now, it.content_updated_at),
      bumpGroupVersion(db, it.group_id),
    ]);
  } catch (e) {
    if (!String(e).includes("UNIQUE")) throw e;
    const who = await db.prepare(
      "SELECT m.display_name AS name FROM claims c JOIN members m ON m.id = c.claimer_member_id WHERE c.item_id = ? AND c.status IN ('active','frozen')",
    ).bind(it.id).first<{ name: string }>();
    throw Object.assign(new ApiError(409, "already_claimed", "Someone just said they'll get this."), { by: who?.name ?? null });
  }
  return c.json({ ok: true }, 201);
});

/** The giver's share of one person's list: current items on their list the giver can see (no off-list gifts). */
async function fairShare(db: D1Database, giverId: string, ownerId: string) {
  const row = await db.prepare(
    `SELECT COUNT(*) AS total,
            SUM(CASE WHEN EXISTS (SELECT 1 FROM claims c WHERE c.item_id = i.id AND c.claimer_member_id = ? AND c.status = 'active') THEN 1 ELSE 0 END) AS mine
     FROM items i
     WHERE i.owner_member_id = ? AND i.status = 'active' AND i.private_for_member_id IS NULL
       AND (i.visibility = 'everyone' OR EXISTS (SELECT 1 FROM item_visibility v WHERE v.item_id = i.id AND v.member_id = ?))`,
  ).bind(giverId, ownerId, giverId).first<{ total: number; mine: number | null }>();
  return { total: row?.total ?? 0, mine: row?.mine ?? 0 };
}

/** "I'm not getting this": releases the claim; an off-list gift is deleted (C-CLM-21). */
lists.delete("/api/items/:id/claim", async (c) => {
  const { it, me } = await itemAndMe(c, c.req.param("id"));
  const db = c.env.DB;
  if (it.private_for_member_id === me.memberId) {
    await db.batch([db.prepare("DELETE FROM items WHERE id = ?").bind(it.id), bumpGroupVersion(db, it.group_id)]);
    return c.json({ ok: true });
  }
  const r = await db.prepare(
    "UPDATE claims SET status = 'released', released_at = ?, release_reason = 'unclaimed' WHERE item_id = ? AND claimer_member_id = ? AND status IN ('active','frozen')",
  ).bind(Date.now(), it.id, me.memberId).run();
  if (!r.meta.changes) throw notFound();
  await bumpGroupVersion(db, it.group_id).run();
  return c.json({ ok: true });
});

/** Bought switch, and "Got it" on Updated. Only the claimer's own live claim. */
lists.patch("/api/claims/:id", async (c) => {
  const db = c.env.DB;
  const cl = await db.prepare(
    "SELECT c.id, c.claimer_member_id, i.group_id, i.content_updated_at FROM claims c JOIN items i ON i.id = c.item_id WHERE c.id = ? AND c.status IN ('active','frozen')",
  ).bind(c.req.param("id")).first<{ id: string; claimer_member_id: string; group_id: string; content_updated_at: number }>();
  if (!cl) throw notFound();
  const me = await memberOf(c, cl.group_id);
  if (cl.claimer_member_id !== me.memberId) throw notFound();
  const b = await v.jsonBody(c.req.raw);
  const stmts: D1PreparedStatement[] = [];
  if (b.bought !== undefined) {
    if (typeof b.bought !== "boolean") throw Errors.validation("Bought wasn't in the expected format.");
    stmts.push(db.prepare("UPDATE claims SET purchased = ?, purchased_at = ? WHERE id = ?").bind(b.bought ? 1 : 0, b.bought ? Date.now() : null, cl.id));
  }
  if (b.seenUpdate === true) stmts.push(db.prepare("UPDATE claims SET last_seen_item_version_at = ? WHERE id = ?").bind(cl.content_updated_at, cl.id));
  if (!stmts.length) throw Errors.validation("Nothing to change.");
  await db.batch(stmts); // only the claimer sees these, so the group version isn't bumped
  return c.json({ ok: true });
});

// ---------- My claims (§5) ----------

lists.get("/api/groups/:gid/my-claims", async (c) => {
  const me = await memberOf(c, c.req.param("gid"));
  const db = c.env.DB;
  const people = await othersInGroup(db, me);
  const { results } = await db.prepare(
    `SELECT i.*, c.id AS claim_id, c.purchased, c.last_seen_item_version_at FROM claims c JOIN items i ON i.id = c.item_id
     WHERE c.claimer_member_id = ? AND c.status IN ('active','frozen') AND i.group_id = ? AND i.status IN ('active','deleted')`,
  ).bind(me.memberId, me.groupId).all<ItemRow & { claim_id: string; purchased: number; last_seen_item_version_at: number }>();
  const l = await linksFor(db, results.map((r) => r.id));
  const sections = [];
  for (const p of people) {
    const mine = results.filter((r) => r.owner_member_id === p.id).map((r) => ({
      ...shape(r, l), claimId: r.claim_id, bought: r.purchased === 1, offList: !!r.private_for_member_id,
      removed: r.status === "deleted", updated: !r.private_for_member_id && r.content_updated_at > r.last_seen_item_version_at,
    })).sort(order);
    const fs = await fairShare(db, me.memberId, p.id);
    sections.push({
      id: p.id, displayName: p.display_name, items: mine,
      count: mine.length, bought: mine.filter((x) => x.bought).length,
      reminder: fairShareHolds(fs.mine, fs.total) ? { mine: fs.mine, total: fs.total } : null,
    });
  }
  const { results: notes } = await db.prepare(
    "SELECT id, recipient_name_snapshot AS name, item_title_snapshot AS title FROM tombstones WHERE claimer_member_id = ? AND group_id = ? AND dismissed_at IS NULL ORDER BY created_at DESC",
  ).bind(me.memberId, me.groupId).all<{ id: string; name: string; title: string }>();
  return c.json({ version: await version(db, me.groupId), people: sections, notes });
});

/** "Add something not on [Name's] list" (FR-5.9): saved straight into the giver's claims; only the giver sees it. */
lists.post("/api/groups/:gid/offlist", async (c) => {
  const me = await memberOf(c, c.req.param("gid"));
  const db = c.env.DB;
  const b = await v.jsonBody(c.req.raw);
  const recipient = typeof b.recipientId === "string" ? b.recipientId : "";
  const r = await db.prepare("SELECT id FROM members WHERE id = ? AND group_id = ? AND status = 'joined'").bind(recipient, me.groupId).first();
  if (!r || recipient === me.memberId) throw notFound();
  const t = title(b.title);
  const l = links(typeof b.link === "string" && b.link.trim() ? [b.link] : [], "exact");
  const n = notes(b.notes);
  const now = Date.now();
  const id = newId();
  await db.batch([
    db.prepare(
      `INSERT INTO items (id, group_id, owner_member_id, title, mode, notes, visibility, starred, created_at, content_updated_at, private_for_member_id)
       VALUES (?, ?, ?, ?, 'exact_product', ?, 'specific_members', 0, ?, ?, ?)`,
    ).bind(id, me.groupId, recipient, t, n, now, now, me.memberId),
    ...l.map((u, i) => db.prepare("INSERT INTO product_links (id, item_id, position, url, created_at) VALUES (?, ?, ?, ?, ?)").bind(newId(), id, i + 1, u, now)),
    db.prepare("INSERT INTO claims (id, item_id, claimer_member_id, claimed_at, last_seen_item_version_at) VALUES (?, ?, ?, ?, ?)").bind(newId(), id, me.memberId, now, now),
  ]); // only the giver sees it: no version bump needed
  return c.json({ item: { id } }, 201);
});

/**
 * Edit an off-list gift (dev comment C2, TPM 2026-12-05): name, link and notes. Only the giver who added it
 * (private_for_member_id) can; to anyone else, the person it's for included, it doesn't exist (404).
 */
lists.patch("/api/offlist/:id", async (c) => {
  const { it, me } = await itemAndMe(c, c.req.param("id"));
  if (!it.private_for_member_id || it.private_for_member_id !== me.memberId || it.status !== "active") throw notFound();
  const db = c.env.DB;
  const b = await v.jsonBody(c.req.raw);
  const t = title(b.title);
  const l = links(typeof b.link === "string" && b.link.trim() ? [b.link] : [], "exact");
  const n = notes(b.notes);
  const now = Date.now();
  await db.batch([
    db.prepare("UPDATE items SET title = ?, notes = ?, content_updated_at = ? WHERE id = ?").bind(t, n, now, it.id),
    db.prepare("DELETE FROM product_links WHERE item_id = ?").bind(it.id),
    ...l.map((u, i) => db.prepare("INSERT INTO product_links (id, item_id, position, url, created_at) VALUES (?, ?, ?, ?, ?)").bind(newId(), it.id, i + 1, u, now)),
    // The giver is also the only claimer: keep their "Updated" badge off for their own edit.
    db.prepare("UPDATE claims SET last_seen_item_version_at = ? WHERE item_id = ? AND claimer_member_id = ?").bind(now, it.id, me.memberId),
  ]); // only the giver sees it: no group version bump needed
  return c.json({ item: { id: it.id } });
});

/** Dismiss a "No longer on [Name's] list" note. */
lists.delete("/api/tombstones/:id", async (c) => {
  const db = c.env.DB;
  const t = await db.prepare("SELECT id, group_id, claimer_member_id FROM tombstones WHERE id = ? AND dismissed_at IS NULL").bind(c.req.param("id")).first<{ id: string; group_id: string; claimer_member_id: string }>();
  if (!t) throw notFound();
  const me = await memberOf(c, t.group_id);
  if (t.claimer_member_id !== me.memberId) throw notFound();
  await db.prepare("UPDATE tombstones SET dismissed_at = ? WHERE id = ?").bind(Date.now(), t.id).run();
  return c.json({ ok: true });
});
