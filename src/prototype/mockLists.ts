// The prototype's pretend server for My list, Everyone and My claims. It answers the same calls as
// src/worker/routes/lists.ts, with the same input checks and fair-share rule (src/worker/lib/items.ts),
// the same error codes and the same privacy rules: owners never see claims on their own items, hidden
// items are never returned to others, Bought and off-list gifts only to the giver. Nothing leaves the browser.
import { ApiError, Errors } from "../worker/lib/errors";
import { fairShareHolds, fieldError, links, mode, notes, title } from "../worker/lib/items";
import type { MockGroup, MockMember } from "./mockServer";

export type MockItem = {
  id: string; groupId: string; ownerId: string; title: string; mode: "exact" | "choice"; links: string[]; notes: string | null;
  visibility: "everyone" | "some"; visibleTo: string[]; starred: boolean; status: "active" | "removed"; removedAt: number | null;
  createdAt: number; updatedAt: number; privateFor: string | null;
};
export type MockClaim = { id: string; itemId: string; claimerId: string; bought: boolean; seenAt: number; override: boolean };
export type MockNote = { id: string; claimerId: string; groupId: string; name: string; title: string; dismissed: boolean };
export type ListsState = { items: MockItem[]; claims: MockClaim[]; notes: MockNote[]; versions: Record<string, number>; clock: number };

export const newListsState = (): ListsState => ({ items: [], claims: [], notes: [], versions: {}, clock: Date.UTC(2026, 10, 1) });

let seq = 0;
const nid = (p: string) => `${p}${++seq}${Math.random().toString(36).slice(2, 6)}`;
const notFound = () => new ApiError(404, "not_found", "Not found.");

type Ctx = { s: ListsState; groups: MockGroup[]; me: (groupId: string) => MockMember | undefined };

/** Every change moves the clock on, so "newest first" and "Updated" behave as on the server. */
const tick = (s: ListsState) => (s.clock += 1000);
const bump = (s: ListsState, groupId: string) => { s.versions[groupId] = (s.versions[groupId] ?? 0) + 1; };
const canSee = (it: MockItem, memberId: string) =>
  it.privateFor ? it.privateFor === memberId : it.ownerId === memberId || it.visibility === "everyone" || it.visibleTo.includes(memberId);
const order = <T extends { starred: boolean; createdAt: number }>(a: T, b: T) => Number(b.starred) - Number(a.starred) || b.createdAt - a.createdAt;
const shape = (it: MockItem) => ({ id: it.id, title: it.title, mode: it.mode, links: it.links, notes: it.notes, starred: it.starred, createdAt: it.createdAt, updatedAt: it.updatedAt });
const live = (s: ListsState, itemId: string) => s.claims.find((c) => c.itemId === itemId);
const joinedOthers = (g: MockGroup, meId: string) =>
  g.members.filter((m) => m.status === "joined" && m.id !== meId).sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));

function visibility(g: MockGroup, ownerId: string, raw: unknown, rawTo: unknown) {
  if (raw === undefined || raw === "everyone") return { visibility: "everyone" as const, to: [] as string[] };
  if (raw !== "some") throw Errors.validation("Who can see this wasn't in the expected format.");
  const ids = Array.isArray(rawTo) ? [...new Set(rawTo.filter((x): x is string => typeof x === "string"))] : [];
  if (!ids.length) throw fieldError("visibleTo", "Choose at least one person.");
  for (const id of ids) {
    const m = g.members.find((x) => x.id === id);
    if (!m || m.status !== "joined" || id === ownerId) throw fieldError("visibleTo", m ? `${m.name} can't be chosen any more. Pick someone else.` : "Someone you chose can't be chosen any more. Pick someone else.");
  }
  return { visibility: "some" as const, to: ids };
}

function fairShare(s: ListsState, giverId: string, ownerId: string) {
  const items = s.items.filter((i) => i.ownerId === ownerId && i.status === "active" && !i.privateFor && canSee(i, giverId));
  return { total: items.length, mine: items.filter((i) => live(s, i.id)?.claimerId === giverId).length };
}

/** Answers a list call, or returns null when the path isn't one of these. `as` acts as another member (scenario helpers). */
export function handleLists(c: Ctx, method: string, path: string, body: Record<string, unknown>, as?: string): { status: number; body: unknown } | null {
  const { s } = c;
  const meIn = (groupId: string) => {
    const m = as ? c.groups.find((g) => g.id === groupId)?.members.find((x) => x.id === as && x.status === "joined") : c.me(groupId);
    if (!m) throw notFound();
    return m;
  };
  const itemAndMe = (id: string) => {
    const it = s.items.find((x) => x.id === decodeURIComponent(id));
    if (!it) throw notFound();
    return { it, me: meIn(it.groupId), g: c.groups.find((g) => g.id === it.groupId)! };
  };
  const grp = (id: string) => { const g = c.groups.find((x) => x.id === decodeURIComponent(id)); if (!g) throw notFound(); return g; };
  let m: RegExpMatchArray | null;

  if (method === "GET" && (m = path.match(/^\/api\/groups\/([^/]+)\/version$/))) {
    const g = grp(m[1]!); meIn(g.id);
    return { status: 200, body: { version: s.versions[g.id] ?? 0 } };
  }

  if (method === "GET" && (m = path.match(/^\/api\/groups\/([^/]+)\/my-items$/))) {
    const g = grp(m[1]!); const me = meIn(g.id);
    const mine = s.items.filter((i) => i.groupId === g.id && i.ownerId === me.id && !i.privateFor);
    const out = (i: MockItem) => {
      const to = i.visibleTo.filter((id) => g.members.some((x) => x.id === id && x.status === "joined"));
      return { ...shape(i), visibility: i.visibility, visibleTo: i.visibility === "some" ? to : [], nobodyElse: i.visibility === "some" && !to.length, removedAt: i.removedAt };
    };
    return { status: 200, body: {
      version: s.versions[g.id] ?? 0,
      items: mine.filter((i) => i.status === "active").map(out).sort(order),
      removed: mine.filter((i) => i.status === "removed").map(out).sort((a, b) => (b.removedAt ?? 0) - (a.removedAt ?? 0)),
    } };
  }

  if (method === "POST" && (m = path.match(/^\/api\/groups\/([^/]+)\/items$/))) {
    const g = grp(m[1]!); const me = meIn(g.id);
    const md = mode(body.mode); const t = title(body.title); const l = links(body.links, md); const n = notes(body.notes);
    const vis = visibility(g, me.id, body.visibility, body.visibleTo);
    const now = tick(s);
    const it: MockItem = { id: nid("i"), groupId: g.id, ownerId: me.id, title: t, mode: md, links: l, notes: n, visibility: vis.visibility, visibleTo: vis.to,
      starred: body.starred === true, status: "active", removedAt: null, createdAt: now, updatedAt: now, privateFor: null };
    s.items.push(it); bump(s, g.id);
    return { status: 201, body: { item: { id: it.id } } };
  }

  if (method === "PATCH" && (m = path.match(/^\/api\/items\/([^/]+)$/))) {
    const { it, me, g } = itemAndMe(m[1]!);
    if (it.ownerId !== me.id || it.privateFor) throw notFound();
    const keys = Object.keys(body).filter((k) => k !== "expectedUpdatedAt");
    if (keys.length === 1 && keys[0] === "starred") { it.starred = body.starred === true; bump(s, g.id); return { status: 200, body: { ok: true } }; }
    if (typeof body.expectedUpdatedAt === "number" && body.expectedUpdatedAt !== it.updatedAt) throw new ApiError(409, "item_changed", "This item was changed somewhere else. Here's the latest version.");
    if (it.status !== "active") throw new ApiError(409, "not_on_list", "This item isn't on your list.");
    const md = mode(body.mode); const t = title(body.title); const l = links(body.links, md); const n = notes(body.notes);
    const vis = visibility(g, me.id, body.visibility, body.visibleTo);
    Object.assign(it, { mode: md, title: t, links: l, notes: n, visibility: vis.visibility, visibleTo: vis.to, updatedAt: tick(s) });
    if (typeof body.starred === "boolean") it.starred = body.starred;
    bump(s, g.id);
    return { status: 200, body: { ok: true, updatedAt: it.updatedAt } };
  }

  if (method === "POST" && (m = path.match(/^\/api\/items\/([^/]+)\/(remove|restore)$/))) {
    const { it, me, g } = itemAndMe(m[1]!);
    if (it.ownerId !== me.id || it.privateFor) throw notFound();
    if (m[2] === "remove") {
      if (it.status !== "active") throw new ApiError(409, "not_on_list", "This item isn't on your list.");
      it.status = "removed"; it.removedAt = tick(s);
    } else {
      if (it.status !== "removed") throw new ApiError(409, "not_removed", "This item isn't in Removed.");
      it.status = "active"; it.removedAt = null;
    }
    bump(s, g.id);
    return { status: 200, body: { ok: true } };
  }

  if (method === "DELETE" && (m = path.match(/^\/api\/items\/([^/]+)$/))) {
    const { it, me, g } = itemAndMe(m[1]!);
    if (it.ownerId !== me.id || it.privateFor) throw notFound();
    if (it.status !== "removed") throw new ApiError(409, "not_removed", "Remove it first.");
    for (const cl of s.claims.filter((x) => x.itemId === it.id)) s.notes.push({ id: nid("n"), claimerId: cl.claimerId, groupId: g.id, name: me.name, title: it.title, dismissed: false });
    s.claims = s.claims.filter((x) => x.itemId !== it.id);
    s.items = s.items.filter((x) => x.id !== it.id);
    bump(s, g.id);
    return { status: 200, body: { ok: true } };
  }

  if (method === "GET" && (m = path.match(/^\/api\/groups\/([^/]+)\/everyone$/))) {
    const g = grp(m[1]!); const me = meIn(g.id);
    return { status: 200, body: {
      version: s.versions[g.id] ?? 0,
      people: joinedOthers(g, me.id).map((p) => ({
        id: p.id, displayName: p.name,
        items: s.items.filter((i) => i.groupId === g.id && i.ownerId === p.id && canSee(i, me.id)).map((i) => {
          const cl = live(s, i.id);
          const st = i.status === "removed" ? { state: "removed" } : !cl ? { state: "available" } : cl.claimerId === me.id ? { state: "mine" }
            : { state: "taken", by: g.members.find((x) => x.id === cl.claimerId)?.name ?? "" };
          return { ...shape(i), offList: !!i.privateFor, ...st };
        }).sort(order),
      })),
    } };
  }

  if (method === "POST" && (m = path.match(/^\/api\/items\/([^/]+)\/claim$/))) {
    const { it, me, g } = itemAndMe(m[1]!);
    if (it.ownerId === me.id || it.privateFor || !canSee(it, me.id)) throw notFound();
    if (it.status !== "active") throw new ApiError(409, "item_removed", "This item was removed from the list.");
    const taken = live(s, it.id);
    if (taken) throw Object.assign(new ApiError(409, "already_claimed", "Someone just said they'll get this."), { by: g.members.find((x) => x.id === taken.claimerId)?.name ?? null });
    const fs = fairShare(s, me.id, it.ownerId);
    const over = fairShareHolds(fs.mine + 1, fs.total);
    if (over && body.acknowledgeFairShare !== true) throw Object.assign(new ApiError(409, "fair_share_warning", "Leave some for others?"), { mine: fs.mine + 1, total: fs.total });
    s.claims.push({ id: nid("c"), itemId: it.id, claimerId: me.id, bought: false, seenAt: it.updatedAt, override: over });
    bump(s, g.id);
    return { status: 201, body: { ok: true } };
  }

  if (method === "DELETE" && (m = path.match(/^\/api\/items\/([^/]+)\/claim$/))) {
    const { it, me, g } = itemAndMe(m[1]!);
    if (it.privateFor === me.id) { s.items = s.items.filter((x) => x.id !== it.id); s.claims = s.claims.filter((x) => x.itemId !== it.id); bump(s, g.id); return { status: 200, body: { ok: true } }; }
    const cl = s.claims.find((x) => x.itemId === it.id && x.claimerId === me.id);
    if (!cl) throw notFound();
    s.claims = s.claims.filter((x) => x !== cl);
    bump(s, g.id);
    return { status: 200, body: { ok: true } };
  }

  if (method === "PATCH" && (m = path.match(/^\/api\/claims\/([^/]+)$/))) {
    const cl = s.claims.find((x) => x.id === decodeURIComponent(m![1]!));
    if (!cl) throw notFound();
    const it = s.items.find((x) => x.id === cl.itemId)!;
    if (meIn(it.groupId).id !== cl.claimerId) throw notFound();
    if (typeof body.bought === "boolean") cl.bought = body.bought;
    if (body.seenUpdate === true) cl.seenAt = it.updatedAt;
    return { status: 200, body: { ok: true } };
  }

  if (method === "GET" && (m = path.match(/^\/api\/groups\/([^/]+)\/my-claims$/))) {
    const g = grp(m[1]!); const me = meIn(g.id);
    const mine = s.claims.filter((x) => x.claimerId === me.id).map((cl) => ({ cl, it: s.items.find((i) => i.id === cl.itemId)! })).filter((x) => x.it && x.it.groupId === g.id);
    return { status: 200, body: {
      version: s.versions[g.id] ?? 0,
      people: joinedOthers(g, me.id).map((p) => {
        const items = mine.filter((x) => x.it.ownerId === p.id).map(({ cl, it }) => ({
          ...shape(it), claimId: cl.id, bought: cl.bought, offList: !!it.privateFor, removed: it.status === "removed", updated: !it.privateFor && it.updatedAt > cl.seenAt,
        })).sort(order);
        const fs = fairShare(s, me.id, p.id);
        return { id: p.id, displayName: p.name, items, count: items.length, bought: items.filter((x) => x.bought).length, reminder: fairShareHolds(fs.mine, fs.total) ? fs : null };
      }),
      notes: s.notes.filter((n) => n.claimerId === me.id && n.groupId === g.id && !n.dismissed).reverse().map((n) => ({ id: n.id, name: n.name, title: n.title })),
    } };
  }

  if (method === "POST" && (m = path.match(/^\/api\/groups\/([^/]+)\/offlist$/))) {
    const g = grp(m[1]!); const me = meIn(g.id);
    const r = g.members.find((x) => x.id === body.recipientId && x.status === "joined");
    if (!r || r.id === me.id) throw notFound();
    const t = title(body.title); const l = links(typeof body.link === "string" && body.link.trim() ? [body.link] : [], "exact"); const n = notes(body.notes);
    const now = tick(s);
    const it: MockItem = { id: nid("i"), groupId: g.id, ownerId: r.id, title: t, mode: "exact", links: l, notes: n, visibility: "some", visibleTo: [], starred: false,
      status: "active", removedAt: null, createdAt: now, updatedAt: now, privateFor: me.id };
    s.items.push(it);
    s.claims.push({ id: nid("c"), itemId: it.id, claimerId: me.id, bought: false, seenAt: now, override: false });
    return { status: 201, body: { item: { id: it.id } } };
  }

  // Dev comment C2: the giver edits an off-list gift (same rules as PATCH /api/offlist/:id).
  if (method === "PATCH" && (m = path.match(/^\/api\/offlist\/([^/]+)$/))) {
    const it = s.items.find((x) => x.id === decodeURIComponent(m![1]!));
    if (!it || !it.privateFor || it.status !== "active" || meIn(it.groupId).id !== it.privateFor) throw notFound();
    const t = title(body.title); const l = links(typeof body.link === "string" && body.link.trim() ? [body.link] : [], "exact"); const n = notes(body.notes);
    const now = tick(s);
    Object.assign(it, { title: t, links: l, notes: n, updatedAt: now });
    for (const cl of s.claims) if (cl.itemId === it.id && cl.claimerId === it.privateFor) cl.seenAt = now;
    return { status: 200, body: { item: { id: it.id } } };
  }

  if (method === "DELETE" && (m = path.match(/^\/api\/tombstones\/([^/]+)$/))) {
    const n = s.notes.find((x) => x.id === decodeURIComponent(m![1]!) && !x.dismissed);
    if (!n || meIn(n.groupId).id !== n.claimerId) throw notFound();
    n.dismissed = true;
    return { status: 200, body: { ok: true } };
  }

  return null;
}
