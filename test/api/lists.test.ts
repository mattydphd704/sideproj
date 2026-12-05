// My list, Everyone and My claims (UI_INTERACTION_MAPS §3–§6; TEST_PLAN §2.5–§2.9, §2.12, §2.15).
// What each viewer receives is checked on the raw JSON, so privacy is proven at the server (success criteria 5, 6).
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { freshDb } from "../helpers/db";
import { Client, makeEnv } from "../helpers/api";
import { createGroup } from "../../src/worker/services/groups";
import { formatGroupCode } from "../../src/worker/lib/codes";
import type { Env } from "../../src/worker/env";

let db: D1Database;
let dispose: () => Promise<void>;
let env: Env;
beforeAll(async () => { ({ db, dispose } = await freshDb()); env = makeEnv(db); });
afterAll(async () => { await dispose(); });

type Person = { c: Client; id: string; name: string };
/** A group with these people joined, each in their own "browser". */
async function family<N extends string>(...names: N[]) {
  const g = await createGroup(db, { name: `Fam ${Math.random().toString(36).slice(2, 7)}`, currency: "USD", createdVia: "admin" });
  const people = {} as Record<N, Person>;
  for (const name of names) {
    const c = new Client(env);
    const r = await c.post("/api/join", { code: formatGroupCode(g.group_code), displayName: name, pin: "1234" });
    expect(r.status).toBe(201);
    people[name] = { c, id: r.json.member.id, name };
  }
  return { g, ...people } as { g: typeof g } & Record<N, Person>;
}
const add = async (p: Person, gid: string, body: Record<string, unknown>) => {
  const r = await p.c.post(`/api/groups/${gid}/items`, body);
  expect(r.status, JSON.stringify(r.json)).toBe(201);
  return r.json.item.id as string;
};
const everyone = async (p: Person, gid: string) => (await p.c.get(`/api/groups/${gid}/everyone`)).json;
const claims = async (p: Person, gid: string) => (await p.c.get(`/api/groups/${gid}/my-claims`)).json;
const mine = async (p: Person, gid: string) => (await p.c.get(`/api/groups/${gid}/my-items`)).json;
const itemsOf = (ev: any, ownerName: string) => ev.people.find((x: any) => x.displayName === ownerName)?.items ?? [];
const version = async (p: Person, gid: string) => (await p.c.get(`/api/groups/${gid}/version`)).json.version as number;

describe("My list: items", () => {
  test("[ITM-01] [ITM-12] exact item: 0 or 1 link; links optional; bad addresses refused", async () => {
    const f = await family("Sam");
    await add(f.Sam, f.g.id, { title: "Socks" });
    await add(f.Sam, f.g.id, { title: "Kettle", links: ["https://shop.example.com/kettle"] });
    const two = await f.Sam.c.post(`/api/groups/${f.g.id}/items`, { title: "X", links: ["https://a.com/1", "https://a.com/2"] });
    expect(two.status).toBe(400); expect(two.json.field).toBe("links");
    for (const bad of ["shop.example.com", "ftp://a.com/x", "javascript:alert(1)", "https://localhost"]) {
      const r = await f.Sam.c.post(`/api/groups/${f.g.id}/items`, { title: "X", links: [bad] });
      expect(r.status, bad).toBe(400);
      expect(r.json.message).toBe("That link doesn't look right. Paste the full address, starting with https://");
    }
    const http = await f.Sam.c.post(`/api/groups/${f.g.id}/items`, { title: "Old site", links: ["http://old.example.com/x"] });
    expect(http.status).toBe(201); // G17
  });

  test("[ITM-02] something like this: up to 5 links; a 6th is refused", async () => {
    const f = await family("Sam");
    const five = Array.from({ length: 5 }, (_, i) => `https://a.example.com/${i}`);
    await add(f.Sam, f.g.id, { title: "Mug", mode: "choice", links: five });
    const r = await f.Sam.c.post(`/api/groups/${f.g.id}/items`, { title: "Mug", mode: "choice", links: [...five, "https://a.example.com/6"] });
    expect(r.status).toBe(400);
    expect(r.json.message).toBe("\"Something like this\" can have up to 5 links.");
    const m = await mine(f.Sam, f.g.id);
    expect(m.items[0].links).toEqual(five);
    expect(m.items[0].mode).toBe("choice");
  });

  test("[ITM-03] limits match the database: title 1–100, describe it up to 500, friendly field errors", async () => {
    const f = await family("Sam");
    const empty = await f.Sam.c.post(`/api/groups/${f.g.id}/items`, { title: "  " });
    expect(empty.json).toMatchObject({ error: "validation", field: "title", message: "Enter what it is." });
    expect((await f.Sam.c.post(`/api/groups/${f.g.id}/items`, { title: "x".repeat(101) })).json.field).toBe("title");
    expect((await f.Sam.c.post(`/api/groups/${f.g.id}/items`, { title: "ok", notes: "x".repeat(501) })).json.field).toBe("notes");
    await add(f.Sam, f.g.id, { title: "x".repeat(100), notes: "y".repeat(500) });
  });

  test("[ITM-04] [ITM-05] editing updates the changed time; starring alone doesn't", async () => {
    const f = await family("Sam");
    const id = await add(f.Sam, f.g.id, { title: "Lamp" });
    const before = (await mine(f.Sam, f.g.id)).items[0];
    expect((await f.Sam.c.patch(`/api/items/${id}`, { starred: true })).status).toBe(200);
    const starred = (await mine(f.Sam, f.g.id)).items[0];
    expect(starred.starred).toBe(true); expect(starred.updatedAt).toBe(before.updatedAt);
    const e = await f.Sam.c.patch(`/api/items/${id}`, { title: "Desk lamp", mode: "exact", links: [], notes: "warm white", starred: true });
    expect(e.status).toBe(200);
    const after = (await mine(f.Sam, f.g.id)).items[0];
    expect(after.title).toBe("Desk lamp"); expect(after.notes).toBe("warm white");
    expect(after.updatedAt).toBeGreaterThan(before.updatedAt);
    // [ITM-05] any number of items can be starred
    const ids = [await add(f.Sam, f.g.id, { title: "A" }), await add(f.Sam, f.g.id, { title: "B" })];
    for (const x of ids) await f.Sam.c.patch(`/api/items/${x}`, { starred: true });
    expect((await mine(f.Sam, f.g.id)).items.filter((i: any) => i.starred)).toHaveLength(3);
  });

  test("[ITM-06] 'only these people' allows joined people other than the owner, at least one", async () => {
    const f = await family("Sam", "Alex");
    const none = await f.Sam.c.post(`/api/groups/${f.g.id}/items`, { title: "X", visibility: "some", visibleTo: [] });
    expect(none.json).toMatchObject({ field: "visibleTo", message: "Choose at least one person." });
    const self = await f.Sam.c.post(`/api/groups/${f.g.id}/items`, { title: "X", visibility: "some", visibleTo: [f.Sam.id] });
    expect(self.json).toMatchObject({ field: "visibleTo", message: "Sam can't be chosen any more. Pick someone else." });
    const other = await family("Zed");
    expect((await f.Sam.c.post(`/api/groups/${f.g.id}/items`, { title: "X", visibility: "some", visibleTo: [other.Zed.id] })).status).toBe(400);
    await add(f.Sam, f.g.id, { title: "X", visibility: "some", visibleTo: [f.Alex.id] });
  });

  test("[ITM-07] an item shared only with people who have left shows 'nobody else' to its owner", async () => {
    const f = await family("Sam", "Alex");
    const id = await add(f.Sam, f.g.id, { title: "X", visibility: "some", visibleTo: [f.Alex.id] });
    await db.prepare("UPDATE members SET status = 'removed', removed_at = 1 WHERE id = ?").bind(f.Alex.id).run();
    const it = (await mine(f.Sam, f.g.id)).items.find((i: any) => i.id === id);
    expect(it.nobodyElse).toBe(true); expect(it.visibleTo).toEqual([]);
  });

  test("[ITM-08] only the owner can edit, remove or delete (others get 404, like a missing item)", async () => {
    const f = await family("Sam", "Alex");
    const id = await add(f.Sam, f.g.id, { title: "Lamp" });
    expect((await f.Alex.c.patch(`/api/items/${id}`, { title: "Hacked" })).status).toBe(404);
    expect((await f.Alex.c.post(`/api/items/${id}/remove`)).status).toBe(404);
    expect((await f.Alex.c.del(`/api/items/${id}`)).status).toBe(404);
    const outsider = new Client(env);
    expect((await outsider.patch(`/api/items/${id}`, { starred: true })).status).toBe(404);
  });

  test("[ITM-09] order: starred first, then newest, on My list and on Everyone (G52)", async () => {
    const f = await family("Sam", "Alex");
    const a = await add(f.Sam, f.g.id, { title: "Oldest" });
    await new Promise((r) => setTimeout(r, 5));
    const b = await add(f.Sam, f.g.id, { title: "Middle", starred: true });
    await new Promise((r) => setTimeout(r, 5));
    const c = await add(f.Sam, f.g.id, { title: "Newest" });
    expect((await mine(f.Sam, f.g.id)).items.map((i: any) => i.id)).toEqual([b, c, a]);
    expect(itemsOf(await everyone(f.Alex, f.g.id), "Sam").map((i: any) => i.id)).toEqual([b, c, a]);
  });

  test("[ITM-10] [LIF-01] [LIF-02] remove → restore any time; delete forever only from Removed; claims kept", async () => {
    const f = await family("Sam", "Alex");
    const id = await add(f.Sam, f.g.id, { title: "Lamp" });
    expect((await f.Sam.c.del(`/api/items/${id}`)).status).toBe(409); // not removed yet
    await f.Alex.c.post(`/api/items/${id}/claim`, {});
    expect((await f.Sam.c.post(`/api/items/${id}/remove`)).status).toBe(200);
    expect((await mine(f.Sam, f.g.id)).removed.map((i: any) => i.id)).toEqual([id]);
    // Nothing is deleted automatically (G55): a removed item from long ago is still there.
    await db.prepare("UPDATE items SET deleted_at = 1 WHERE id = ?").bind(id).run();
    expect((await mine(f.Sam, f.g.id)).removed).toHaveLength(1);
    expect(itemsOf(await everyone(f.Alex, f.g.id), "Sam")[0].state).toBe("removed"); // "Removed by Sam"
    expect((await claims(f.Alex, f.g.id)).people[0].items[0].removed).toBe(true); // claim kept
    expect((await f.Sam.c.post(`/api/items/${id}/restore`)).status).toBe(200);
    expect((await mine(f.Sam, f.g.id)).items[0].id).toBe(id);
    expect(itemsOf(await everyone(f.Alex, f.g.id), "Sam")[0].state).toBe("mine"); // claim intact
  });

  test("[ITM-13] [DSH-02] every change bumps the group version", async () => {
    const f = await family("Sam", "Alex");
    let v0 = await version(f.Alex, f.g.id);
    const step = async (fn: () => Promise<unknown>) => { await fn(); const v1 = await version(f.Alex, f.g.id); expect(v1).toBeGreaterThan(v0); v0 = v1; };
    let id = "";
    await step(async () => { id = await add(f.Sam, f.g.id, { title: "Lamp" }); });
    await step(() => f.Sam.c.patch(`/api/items/${id}`, { starred: true }));
    await step(() => f.Sam.c.patch(`/api/items/${id}`, { title: "Lamp 2", links: [] }));
    await step(() => f.Alex.c.post(`/api/items/${id}/claim`, {}));
    await step(() => f.Alex.c.del(`/api/items/${id}/claim`));
    await step(() => f.Sam.c.post(`/api/items/${id}/remove`));
    await step(() => f.Sam.c.post(`/api/items/${id}/restore`));
  });

  test("[ITM-04] a stale edit gets 409 item_changed", async () => {
    const f = await family("Sam");
    const id = await add(f.Sam, f.g.id, { title: "Lamp" });
    const it = (await mine(f.Sam, f.g.id)).items[0];
    await f.Sam.c.patch(`/api/items/${id}`, { title: "Lamp B", expectedUpdatedAt: it.updatedAt });
    const stale = await f.Sam.c.patch(`/api/items/${id}`, { title: "Lamp C", expectedUpdatedAt: it.updatedAt });
    expect(stale.status).toBe(409); expect(stale.json.error).toBe("item_changed");
  });
});

describe("What each viewer receives", () => {
  test("[VIS-01] the owner never receives claim information, in any item state", async () => {
    const f = await family("Sam", "Alex");
    const a = await add(f.Sam, f.g.id, { title: "A" });
    const b = await add(f.Sam, f.g.id, { title: "B" });
    await f.Alex.c.post(`/api/items/${a}/claim`, {});
    await f.Alex.c.post(`/api/items/${b}/claim`, {});
    const cl = (await claims(f.Alex, f.g.id)).people[0].items.find((i: any) => i.id === a);
    await f.Alex.c.patch(`/api/claims/${cl.claimId}`, { bought: true });
    await f.Sam.c.post(`/api/items/${b}/remove`);
    // Sam's own items, in every response Sam gets: no claimer, no state, no Bought.
    const ownView = JSON.stringify(await mine(f.Sam, f.g.id));
    expect(ownView).not.toMatch(/"by"|claim|bought|"state"|taken|Alex/i);
    expect(JSON.stringify(await everyone(f.Sam, f.g.id))).not.toMatch(/"A"|"B"|"by"|bought/); // Everyone excludes Sam's own items
    const samClaims = await claims(f.Sam, f.g.id);
    expect(samClaims.people.every((p: any) => p.items.length === 0)).toBe(true); // only Sam's own claims, never claims on Sam's items
  });

  test("[VIS-02] [CLM-08] hidden items are never sent to others, not even a count; claiming one is 404", async () => {
    const f = await family("Sam", "Alex", "Jo");
    await add(f.Sam, f.g.id, { title: "Public" });
    const secret = await add(f.Sam, f.g.id, { title: "Surprise for Alex", visibility: "some", visibleTo: [f.Alex.id] });
    const jo = JSON.stringify(await everyone(f.Jo, f.g.id));
    expect(jo).not.toContain("Surprise"); expect(jo).not.toContain(secret);
    expect(itemsOf(await everyone(f.Jo, f.g.id), "Sam")).toHaveLength(1);
    expect(itemsOf(await everyone(f.Alex, f.g.id), "Sam")).toHaveLength(2);
    const r = await f.Jo.c.post(`/api/items/${secret}/claim`, {});
    const missing = await f.Jo.c.post(`/api/items/nope/claim`, {});
    expect(r.status).toBe(404); expect(r.json).toEqual(missing.json);
  });

  test("[VIS-03] Bought is sent only to the claimer", async () => {
    const f = await family("Sam", "Alex", "Jo");
    const id = await add(f.Sam, f.g.id, { title: "A" });
    await f.Alex.c.post(`/api/items/${id}/claim`, {});
    const cl = (await claims(f.Alex, f.g.id)).people.find((p: any) => p.displayName === "Sam").items[0];
    await f.Alex.c.patch(`/api/claims/${cl.claimId}`, { bought: true });
    expect((await claims(f.Alex, f.g.id)).people.find((p: any) => p.displayName === "Sam").items[0].bought).toBe(true);
    expect(JSON.stringify(await everyone(f.Jo, f.g.id))).not.toContain("bought");
  });

  test("[VIS-04] others see '[Name] is getting this'", async () => {
    const f = await family("Sam", "Alex", "Jo");
    const id = await add(f.Sam, f.g.id, { title: "A" });
    await f.Alex.c.post(`/api/items/${id}/claim`, {});
    expect(itemsOf(await everyone(f.Jo, f.g.id), "Sam")[0]).toMatchObject({ state: "taken", by: "Alex" });
    expect(itemsOf(await everyone(f.Alex, f.g.id), "Sam")[0]).toMatchObject({ state: "mine" });
  });

  test("[VIS-05] Updated shows for the claimer after an edit, and clears with Got it", async () => {
    const f = await family("Sam", "Alex");
    const id = await add(f.Sam, f.g.id, { title: "A" });
    await f.Alex.c.post(`/api/items/${id}/claim`, {});
    const sam = () => claims(f.Alex, f.g.id).then((x) => x.people.find((p: any) => p.displayName === "Sam").items[0]);
    expect((await sam()).updated).toBe(false);
    await f.Sam.c.patch(`/api/items/${id}`, { starred: true });
    expect((await sam()).updated).toBe(false); // a star isn't a change to what to buy
    await f.Sam.c.patch(`/api/items/${id}`, { title: "A, blue" });
    const it = await sam();
    expect(it.updated).toBe(true);
    await f.Alex.c.patch(`/api/claims/${it.claimId}`, { seenUpdate: true });
    expect((await sam()).updated).toBe(false);
  });

  test("[VIS-06] [VIS-07] [LIF-03] removed: others see 'Removed by'; deleted forever: only the claimer gets a note", async () => {
    const f = await family("Sam", "Alex", "Jo");
    const id = await add(f.Sam, f.g.id, { title: "Lamp" });
    await f.Alex.c.post(`/api/items/${id}/claim`, {});
    await f.Sam.c.post(`/api/items/${id}/remove`);
    expect(itemsOf(await everyone(f.Jo, f.g.id), "Sam")[0].state).toBe("removed");
    expect((await f.Sam.c.del(`/api/items/${id}`)).status).toBe(200);
    expect(itemsOf(await everyone(f.Jo, f.g.id), "Sam")).toHaveLength(0);
    const a = await claims(f.Alex, f.g.id);
    expect(a.notes).toEqual([expect.objectContaining({ name: "Sam", title: "Lamp" })]);
    expect((await claims(f.Jo, f.g.id)).notes).toEqual([]);
    expect((await claims(f.Sam, f.g.id)).notes).toEqual([]);
    expect((await f.Jo.c.del(`/api/tombstones/${a.notes[0].id}`)).status).toBe(404);
    expect((await f.Alex.c.del(`/api/tombstones/${a.notes[0].id}`)).status).toBe(200);
    expect((await claims(f.Alex, f.g.id)).notes).toEqual([]);
  });

  test("[VIS-09] who an item is shared with is sent only to its owner", async () => {
    const f = await family("Sam", "Alex");
    await add(f.Sam, f.g.id, { title: "A", visibility: "some", visibleTo: [f.Alex.id] });
    expect((await mine(f.Sam, f.g.id)).items[0].visibleTo).toEqual([f.Alex.id]);
    expect(JSON.stringify(await everyone(f.Alex, f.g.id))).not.toMatch(/visibleTo|visibility/);
  });

  test("[VIS-10] no list response ever contains PIN hashes, salts or tokens", async () => {
    const f = await family("Sam", "Alex");
    const id = await add(f.Sam, f.g.id, { title: "A" });
    await f.Alex.c.post(`/api/items/${id}/claim`, {});
    const all = JSON.stringify([await mine(f.Sam, f.g.id), await everyone(f.Alex, f.g.id), await claims(f.Alex, f.g.id), await f.Alex.c.get(`/api/groups/${f.g.id}/version`)]);
    expect(all).not.toMatch(/pin_hash|pin_salt|token_hash|pinHash|salt|pepper/i);
  });

  test("[DSH-01] Everyone: one section per joined person except me, A–Z, even when empty", async () => {
    const f = await family("Sam", "alex", "Jo");
    const ev = await everyone(f.Jo, f.g.id);
    expect(ev.people.map((p: any) => p.displayName)).toEqual(["alex", "Sam"]);
    expect(ev.people.every((p: any) => Array.isArray(p.items))).toBe(true);
  });

  test("[DSH-03] the version check is one statement and needs the group's cookie", async () => {
    const f = await family("Sam");
    expect((await f.Sam.c.get(`/api/groups/${f.g.id}/version`)).json).toEqual({ version: expect.any(Number) });
    expect((await new Client(env).get(`/api/groups/${f.g.id}/version`)).status).toBe(404);
  });
});

describe("Claims", () => {
  test("[CLM-06] [CLM-07] [CLM-10] claim → in My claims; can't claim your own; unclaim → available again", async () => {
    const f = await family("Sam", "Alex");
    const id = await add(f.Sam, f.g.id, { title: "A" });
    expect((await f.Sam.c.post(`/api/items/${id}/claim`, {})).status).toBe(404);
    expect((await f.Alex.c.post(`/api/items/${id}/claim`, {})).status).toBe(201);
    expect((await claims(f.Alex, f.g.id)).people[0]).toMatchObject({ displayName: "Sam", count: 1, bought: 0 });
    expect((await f.Alex.c.del(`/api/items/${id}/claim`)).status).toBe(200);
    expect(itemsOf(await everyone(f.Alex, f.g.id), "Sam")[0].state).toBe("available");
    expect((await claims(f.Alex, f.g.id)).people[0].items).toEqual([]);
  });

  test("[CLM-09] can't claim a removed item", async () => {
    const f = await family("Sam", "Alex");
    const id = await add(f.Sam, f.g.id, { title: "A" });
    await f.Sam.c.post(`/api/items/${id}/remove`);
    const r = await f.Alex.c.post(`/api/items/${id}/claim`, {});
    expect(r.status).toBe(409); expect(r.json.error).toBe("item_removed");
  });

  test("[CLM-11] mark bought, then unmark", async () => {
    const f = await family("Sam", "Alex");
    const id = await add(f.Sam, f.g.id, { title: "A" });
    await f.Alex.c.post(`/api/items/${id}/claim`, {});
    const it = (await claims(f.Alex, f.g.id)).people[0].items[0];
    await f.Alex.c.patch(`/api/claims/${it.claimId}`, { bought: true });
    expect((await claims(f.Alex, f.g.id)).people[0]).toMatchObject({ bought: 1 });
    await f.Alex.c.patch(`/api/claims/${it.claimId}`, { bought: false });
    expect((await claims(f.Alex, f.g.id)).people[0]).toMatchObject({ bought: 0 });
    expect((await f.Sam.c.patch(`/api/claims/${it.claimId}`, { bought: true })).status).toBe(404); // not theirs
  });

  test("[CLM-12] My claims: a section for every joined person except me, A–Z", async () => {
    const f = await family("Zoe", "Sam", "Alex");
    expect((await claims(f.Sam, f.g.id)).people.map((p: any) => p.displayName)).toEqual(["Alex", "Zoe"]);
  });

  test("[CLM-13] simultaneous claims: one succeeds, the others hear who was faster", async () => {
    const f = await family("Sam", "A1", "A2", "A3", "A4", "A5");
    const id = await add(f.Sam, f.g.id, { title: "Bike" });
    const rs = await Promise.all((["A1", "A2", "A3", "A4", "A5"] as const).map((n) => f[n].c.post(`/api/items/${id}/claim`, {})));
    expect(rs.filter((r) => r.status === 201)).toHaveLength(1);
    const lost = rs.filter((r) => r.status === 409);
    expect(lost).toHaveLength(4);
    for (const r of lost) { expect(r.json.error).toBe("already_claimed"); expect(r.json.message).toBe("Someone just said they'll get this."); }
  });
});

describe("Fair share (G45)", () => {
  async function listOf(n: number) {
    const f = await family("Sam", "Alex", "Jo");
    const ids: string[] = [];
    for (let i = 0; i < n; i++) ids.push(await add(f.Sam, f.g.id, { title: `Item ${i}` }));
    return { f, ids };
  }
  const tryClaim = (p: Person, id: string, ack = false) => p.c.post(`/api/items/${id}/claim`, ack ? { acknowledgeFairShare: true } : {});

  test("[FS-01] warning at 3 of 5, 4 of 6, 6 of 10; none at 2 of 5, 5 of 10, or on lists of 4 or fewer", async () => {
    for (const [n, warnAt] of [[5, 3], [6, 4], [10, 6], [4, null]] as const) {
      const { f, ids } = await listOf(n);
      for (let i = 0; i < n; i++) {
        const r = await tryClaim(f.Alex, ids[i]!);
        if (warnAt !== null && i + 1 === warnAt) {
          expect(r.status, `${i + 1} of ${n}`).toBe(409);
          expect(r.json).toMatchObject({ error: "fair_share_warning", mine: warnAt, total: n });
          break;
        }
        expect(r.status, `${i + 1} of ${n}`).toBe(201);
      }
    }
  });

  test("[FS-02] removed items and off-list gifts don't count", async () => {
    const { f, ids } = await listOf(5);
    await f.Sam.c.post(`/api/items/${ids[4]}/remove`); // now 4 current items: below the 5-item floor
    for (const id of ids.slice(0, 4)) expect((await tryClaim(f.Alex, id)).status).toBe(201);
    await f.Alex.c.post(`/api/groups/${f.g.id}/offlist`, { recipientId: f.Sam.id, title: "Scarf" });
    expect((await claims(f.Alex, f.g.id)).people.find((p: any) => p.displayName === "Sam").reminder).toBeNull();
  });

  test("[FS-03] [FS-04] the warning comes on every claim over the line; 'Get it anyway' records the override", async () => {
    const { f, ids } = await listOf(5);
    await tryClaim(f.Alex, ids[0]!); await tryClaim(f.Alex, ids[1]!);
    expect((await tryClaim(f.Alex, ids[2]!)).status).toBe(409);
    expect((await tryClaim(f.Alex, ids[2]!, true)).status).toBe(201);
    expect((await tryClaim(f.Alex, ids[3]!)).status).toBe(409); // again on the next one
    const row = await db.prepare("SELECT fair_share_override FROM claims WHERE item_id = ?").bind(ids[2]).first<{ fair_share_override: number }>();
    expect(row!.fair_share_override).toBe(1);
  });

  test("[FS-06] [FS-07] the reminder appears and clears; the owner never gets fair-share information", async () => {
    const { f, ids } = await listOf(5);
    for (const id of ids.slice(0, 3)) await tryClaim(f.Alex, id, true);
    const sam = () => claims(f.Alex, f.g.id).then((x) => x.people.find((p: any) => p.displayName === "Sam"));
    expect((await sam()).reminder).toEqual({ mine: 3, total: 5 });
    await f.Alex.c.del(`/api/items/${ids[0]}/claim`);
    expect((await sam()).reminder).toBeNull();
    const owner = JSON.stringify([await mine(f.Sam, f.g.id), await everyone(f.Sam, f.g.id), await claims(f.Sam, f.g.id)]);
    expect(owner).not.toMatch(/reminder":\{|fair/);
  });
});

describe("Off-list gifts (FR-5.9)", () => {
  test("[OFF-01] returned only to the giver: never to the person it's for, never to others", async () => {
    const f = await family("Sam", "Alex", "Jo");
    const r = await f.Alex.c.post(`/api/groups/${f.g.id}/offlist`, { recipientId: f.Sam.id, title: "Secret scarf", link: "https://shop.example.com/scarf", notes: "red" });
    expect(r.status).toBe(201);
    const alexSam = (await claims(f.Alex, f.g.id)).people.find((p: any) => p.displayName === "Sam");
    expect(alexSam.items[0]).toMatchObject({ title: "Secret scarf", offList: true, links: ["https://shop.example.com/scarf"], notes: "red" });
    expect(itemsOf(await everyone(f.Alex, f.g.id), "Sam")[0]).toMatchObject({ offList: true, state: "mine" });
    for (const p of [f.Sam, f.Jo]) {
      const raw = JSON.stringify([await mine(p, f.g.id), await everyone(p, f.g.id), await claims(p, f.g.id)]);
      expect(raw, p.name).not.toContain("Secret scarf");
    }
    expect((await f.Jo.c.post(`/api/items/${r.json.item.id}/claim`, {})).status).toBe(404);
    expect((await f.Sam.c.patch(`/api/items/${r.json.item.id}`, { title: "x" })).status).toBe(404);
    expect((await f.Alex.c.post(`/api/groups/${f.g.id}/offlist`, { recipientId: f.Alex.id, title: "Me" })).status).toBe(404);
  });

  test("[OFF-02] stopping an off-list gift deletes it", async () => {
    const f = await family("Sam", "Alex");
    const r = await f.Alex.c.post(`/api/groups/${f.g.id}/offlist`, { recipientId: f.Sam.id, title: "Scarf" });
    expect((await f.Alex.c.del(`/api/items/${r.json.item.id}/claim`)).status).toBe(200);
    expect(await db.prepare("SELECT id FROM items WHERE id = ?").bind(r.json.item.id).first()).toBeNull();
  });
});

describe("Editing an off-list gift (dev comment C2)", () => {
  test("[OFF-03] only the giver edits name, link and notes; the person it's for and others get 404 and never see it", async () => {
    const f = await family("Sam", "Alex", "Jo");
    const r = await f.Alex.c.post(`/api/groups/${f.g.id}/offlist`, { recipientId: f.Sam.id, title: "Scarf", link: "https://a.example.com/s", notes: "red" });
    const id = r.json.item.id;
    const versionBefore = (await db.prepare("SELECT version FROM groups WHERE id = ?").bind(f.g.id).first<{ version: number }>())!.version;
    const e = await f.Alex.c.patch(`/api/offlist/${id}`, { title: "Wool scarf", link: "https://b.example.com/w", notes: "blue" });
    expect(e.status, JSON.stringify(e.json)).toBe(200);
    const alexSam = (await claims(f.Alex, f.g.id)).people.find((p: any) => p.displayName === "Sam");
    expect(alexSam.items[0]).toMatchObject({ title: "Wool scarf", links: ["https://b.example.com/w"], notes: "blue", offList: true, updated: false });
    // Link removed by sending none.
    await f.Alex.c.patch(`/api/offlist/${id}`, { title: "Wool scarf", notes: "" });
    expect((await claims(f.Alex, f.g.id)).people.find((p: any) => p.displayName === "Sam").items[0].links).toEqual([]);
    for (const p of [f.Sam, f.Jo]) {
      expect((await p.c.patch(`/api/offlist/${id}`, { title: "Hacked" })).status, p.name).toBe(404);
      expect(JSON.stringify([await mine(p, f.g.id), await everyone(p, f.g.id), await claims(p, f.g.id)])).not.toContain("scarf");
    }
    // Nothing for the rest of the group to refresh: the group version doesn't move.
    expect((await db.prepare("SELECT version FROM groups WHERE id = ?").bind(f.g.id).first<{ version: number }>())!.version).toBe(versionBefore);
    // Same checks as adding.
    const bad = await f.Alex.c.patch(`/api/offlist/${id}`, { title: "" });
    expect(bad.status).toBe(400);
    // A normal item can't be edited through this path, even by its owner.
    const own = await f.Sam.c.post(`/api/groups/${f.g.id}/items`, { title: "Kettle" });
    expect((await f.Sam.c.patch(`/api/offlist/${own.json.item.id}`, { title: "x" })).status).toBe(404);
  });
});

describe("Access", () => {
  test("lists need the group's own cookie: other groups and strangers get 404", async () => {
    const f = await family("Sam");
    const other = await family("Zed");
    for (const path of ["my-items", "everyone", "my-claims"]) {
      expect((await other.Zed.c.get(`/api/groups/${f.g.id}/${path}`)).status).toBe(404);
      expect((await new Client(env).get(`/api/groups/${f.g.id}/${path}`)).status).toBe(404);
    }
  });

  test("changes need the CSRF header", async () => {
    const f = await family("Sam");
    const r = await f.Sam.c.call("POST", `/api/groups/${f.g.id}/items`, { title: "X" }, { csrf: false });
    expect(r.status).toBe(403);
  });
});
