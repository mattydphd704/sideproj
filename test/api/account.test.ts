// prod-push1 additions (UI_INTERACTION_MAPS §7): code at request time (SET), the creator adds names (PPL),
// sign out on this device (OUT), and PIN reset without letting a code-holder take over a name (RST, S-2).
import { afterAll, beforeAll, describe, expect, test } from "vitest";
import { freshDb } from "../helpers/db";
import { Client, makeEnv } from "../helpers/api";
import { createGroup } from "../../src/worker/services/groups";
import { approveRequest, declineRequest } from "../../src/worker/services/groupRequests";
import { formatGroupCode } from "../../src/worker/lib/codes";
import type { Env } from "../../src/worker/env";

const KEY = "test-admin-key-0123456789abcdef-0123456789";
let db: D1Database; let dispose: () => Promise<void>; let env: Env;
beforeAll(async () => { ({ db, dispose } = await freshDb()); env = makeEnv(db, { ADMIN_KEY: KEY }); });
afterAll(async () => { await dispose(); });
const client = () => new Client(env);
let seq = 0;

/** Someone asks for a group; returns their browser, the request id and the code they were shown. */
async function ask(groupName = `Fam ${++seq}`, displayName = "Pat", pin = "1357") {
  const c = client();
  const r = await c.post("/api/group-requests", { groupName, currency: "USD", displayName, pin });
  expect(r.status).toBe(201);
  return { c, id: r.json.request.id as string, code: r.json.request.code as string, pin, displayName };
}
async function adminPlanApply(ops: unknown[], protocol = "giftlist-admin/1.2") {
  const a = client(); const h = { "x-admin-key": KEY };
  const changeId = `c-${++seq}`;
  const p = await a.call("POST", "/api/admin/plan", { protocol, changeId, ops }, { headers: h });
  expect(p.status, JSON.stringify(p.json)).toBe(200);
  const r = await a.call("POST", "/api/admin/apply", { changeId, planId: p.json.planId }, { headers: h });
  expect(r.status, JSON.stringify(r.json)).toBe(200);
  return p.json;
}

describe("§7.1 the group code is given when you ask", () => {
  test("[SET-01] the code is shown to the requester at once, and again on their Waiting screen", async () => {
    const q = await ask();
    expect(q.code).toMatch(/^[2-9A-Z]{4}-[2-9A-Z]{4}$/);
    expect((await q.c.get("/api/group-requests/current")).json.code).toBe(q.code);
    expect((await client().get("/api/group-requests/current")).status).toBe(404); // nobody else's browser
  });
  test("[SET-02] [SET-03] before approval the code says 'waiting'; after approval it's the group's code", async () => {
    const q = await ask();
    const before = await client().post("/api/groups/lookup", { code: q.code });
    expect(before.status).toBe(409);
    expect(before.json).toMatchObject({ error: "group_waiting", message: "This group is waiting for approval. Try again later." });
    const res = await approveRequest(db, q.id);
    expect(formatGroupCode(res!.group.group_code)).toBe(q.code);
    // On a different device: code + name + PIN gets in.
    const other = client();
    const r = await other.post("/api/recover", { code: q.code, displayName: q.displayName, pin: q.pin });
    expect(r.status).toBe(200);
    expect(r.json.group.id).toBe(res!.group.id);
  });
  test("[SET-04] a declined request's code never works, and is never given out again", async () => {
    const q = await ask();
    await declineRequest(db, q.id);
    const r = await client().post("/api/groups/lookup", { code: q.code });
    expect(r.status).toBe(400); expect(r.json.error).toBe("invalid_code");
    const raw = q.code.replace("-", "");
    expect(await db.prepare("SELECT 1 FROM groups WHERE group_code = ?").bind(raw).first()).toBeNull();
  });
  test("[SET-05] codes never clash with existing groups or other reserved codes", async () => {
    const codes = new Set<string>();
    for (let i = 0; i < 10; i++) codes.add((await ask()).code);
    expect(codes.size).toBe(10);
    const { results } = await db.prepare("SELECT reserved_group_code AS c FROM group_requests WHERE reserved_group_code IS NOT NULL").all<{ c: string }>();
    for (const { c } of results) expect(await db.prepare("SELECT 1 FROM groups g WHERE g.group_code = ? AND g.request_id IS NULL").bind(c).first()).toBeNull();
  });
});

async function approvedGroup() {
  const q = await ask();
  const res = await approveRequest(db, q.id);
  await q.c.get("/api/group-requests/current"); // moves the creator's browser in
  return { ...q, gid: res!.group.id };
}

describe("§7.2 the creator adds names", () => {
  test("[PPL-01] only the creator may add names; anyone else gets 404", async () => {
    const g = await approvedGroup();
    expect((await g.c.get(`/api/groups/${g.gid}/members`)).json.iAmCreator).toBe(true);
    const joiner = client();
    await joiner.post("/api/join", { code: g.code, displayName: "Alex", pin: "2468" });
    expect((await joiner.get(`/api/groups/${g.gid}/members`)).json.iAmCreator).toBe(false);
    expect((await joiner.post(`/api/groups/${g.gid}/people`, { names: ["Zed"] })).status).toBe(404);
    expect((await client().post(`/api/groups/${g.gid}/people`, { names: ["Zed"] })).status).toBe(404);
    const admMade = await createGroup(db, { name: "Admin made", currency: "USD", createdVia: "admin" });
    const m = client(); await m.post("/api/join", { code: admMade.group_code, displayName: "Ann", pin: "1111" });
    expect((await m.post(`/api/groups/${admMade.id}/people`, { names: ["Zed"] })).status).toBe(404);
  });
  test("[PPL-02] [PPL-04] names are saved as Not joined yet; each person then makes their own PIN (G47)", async () => {
    const g = await approvedGroup();
    const v0 = (await g.c.get(`/api/groups/${g.gid}/version`)).json.version;
    const r = await g.c.post(`/api/groups/${g.gid}/people`, { names: ["Grandma", "", " Uncle Ray ", "", ""] });
    expect(r.status).toBe(201); expect(r.json.added).toBe(2);
    const people = (await g.c.get(`/api/groups/${g.gid}/members`)).json.members;
    expect(people.map((p: any) => [p.displayName, p.joined])).toEqual([["Grandma", false], ["Pat", true], ["Uncle Ray", false]]);
    expect((await g.c.get(`/api/groups/${g.gid}/version`)).json.version).toBeGreaterThan(v0); // [PPL-06]
    const gm = client();
    const j = await gm.post("/api/join", { code: g.code, displayName: "Grandma", pin: "9753" });
    expect(j.status).toBe(201);
    const row = await db.prepare("SELECT status, joined_via, pin_hash FROM members WHERE group_id = ? AND display_name_norm = 'grandma'").bind(g.gid).first<any>();
    expect(row).toMatchObject({ status: "joined", joined_via: "pin" }); expect(row.pin_hash).toBeTruthy();
  });
  test("[PPL-03] names already in the group or typed twice are refused under their box; nothing saved", async () => {
    const g = await approvedGroup();
    const dup = await g.c.post(`/api/groups/${g.gid}/people`, { names: ["Jo", "pat"] });
    expect(dup.json).toMatchObject({ field: "names.1", message: "pat is already in this group." });
    const twice = await g.c.post(`/api/groups/${g.gid}/people`, { names: ["Jo", "Kim", " jo "] });
    expect(twice.json).toMatchObject({ field: "names.2", message: "You've typed jo twice." });
    const long = await g.c.post(`/api/groups/${g.gid}/people`, { names: ["x".repeat(31)] });
    expect(long.json.field).toBe("names.0");
    expect((await g.c.get(`/api/groups/${g.gid}/members`)).json.members).toHaveLength(1);
  });
});

describe("§7.3 sign out", () => {
  test("[OUT-01] [OUT-02] signs out this device only; the code and PIN get back in", async () => {
    const g = await approvedGroup();
    const phone = client();
    await phone.post("/api/recover", { code: g.code, displayName: "Pat", pin: g.pin });
    expect((await g.c.post(`/api/groups/${g.gid}/sign-out`)).status).toBe(200);
    expect((await g.c.get(`/api/groups/${g.gid}/members`)).status).toBe(404);
    expect((await phone.get(`/api/groups/${g.gid}/members`)).status).toBe(200); // the other device stays in
    expect((await g.c.post("/api/recover", { code: g.code, displayName: "Pat", pin: g.pin })).status).toBe(200);
  });
  test("[OUT-03] signing out needs the group's own cookie", async () => {
    const g = await approvedGroup();
    expect((await client().post(`/api/groups/${g.gid}/sign-out`)).status).toBe(404);
  });
});

describe("§7.4 forgotten PIN (S-2: nobody with only the code can take over a name)", () => {
  test("[RST-01] A: a signed-in device sets a new PIN; it works everywhere, other devices stay signed in", async () => {
    const g = await approvedGroup();
    const phone = client(); await phone.post("/api/recover", { code: g.code, displayName: "Pat", pin: g.pin });
    expect((await g.c.post(`/api/groups/${g.gid}/pin`, { pin: "8642" })).status).toBe(200);
    expect((await client().post("/api/recover", { code: g.code, displayName: "Pat", pin: "8642" })).status).toBe(200);
    expect((await client().post("/api/recover", { code: g.code, displayName: "Pat", pin: g.pin })).status).toBe(401);
    expect((await phone.get(`/api/groups/${g.gid}/members`)).status).toBe(200);
  });
  test("[RST-02] A needs to be signed in as that person: the code alone can't set a PIN", async () => {
    const g = await approvedGroup();
    expect((await client().post(`/api/groups/${g.gid}/pin`, { pin: "0000" })).status).toBe(404);
  });
  test("[RST-03] [RST-04] B: asking is tied to this browser; one open request per person", async () => {
    const g = await approvedGroup();
    const lost = client();
    const r = await lost.post("/api/pin-reset-requests", { code: g.code, displayName: "Pat" });
    expect(r.status).toBe(201); expect(r.json.status).toBe("sent");
    expect((await lost.post("/api/pin-reset-requests", { code: g.code, displayName: "Pat" })).json).toEqual({ status: "already", fromThisDevice: true });
    expect((await client().post("/api/pin-reset-requests", { code: g.code, displayName: "Pat" })).json).toEqual({ status: "already", fromThisDevice: false });
    expect((await lost.post("/api/pin-reset-requests/status", { code: g.code, displayName: "Pat" })).json.status).toBe("pending");
    expect((await client().post("/api/pin-reset-requests/status", { code: g.code, displayName: "Pat" })).json.status).toBe("none");
    // The admin sees it.
    const list = await client().call("GET", "/api/admin/requests", undefined, { headers: { "x-admin-key": KEY } });
    expect(list.json.resets.some((x: any) => x.name === "Pat" && x.groupId === g.gid && x.status === "pending")).toBe(true);
  });
  test("[RST-05] [RST-06] after the admin approves, only the browser that asked can create the new PIN", async () => {
    const g = await approvedGroup();
    const lost = client();
    await lost.post("/api/pin-reset-requests", { code: g.code, displayName: "Pat" });
    const plan = await adminPlanApply([{ op: "member.resetPin", group: g.gid, name: "Pat" }]);
    expect(plan.steps[0].summary).toMatch(/Only the device that asked can create the new PIN/);
    expect((await g.c.get(`/api/groups/${g.gid}/members`)).status).toBe(404); // signed out everywhere
    // A stranger with the code and the name: refused, exactly like a wrong PIN.
    const stranger = await client().post("/api/recover", { code: g.code, displayName: "Pat", pin: "1111" });
    expect(stranger.status).toBe(401); expect(stranger.json.error).toBe("invalid_credentials");
    expect((await lost.post("/api/pin-reset-requests/status", { code: g.code, displayName: "Pat" })).json.status).toBe("approved");
    const ok = await lost.post("/api/recover", { code: g.code, displayName: "Pat", pin: "5555" });
    expect(ok.status).toBe(200); expect(ok.json.pinWasReset).toBe(true);
    expect((await client().post("/api/recover", { code: g.code, displayName: "Pat", pin: "5555" })).status).toBe(200);
    expect((await lost.post("/api/pin-reset-requests/status", { code: g.code, displayName: "Pat" })).json.status).toBe("none"); // used
  });
  test("[RST-07] declined: the PIN stays the same and the asking device is told", async () => {
    const g = await approvedGroup();
    const lost = client();
    await lost.post("/api/pin-reset-requests", { code: g.code, displayName: "Pat" });
    await adminPlanApply([{ op: "pinreset.decline", group: g.gid, name: "Pat" }]);
    expect((await lost.post("/api/pin-reset-requests/status", { code: g.code, displayName: "Pat" })).json.status).toBe("declined");
    expect((await client().post("/api/recover", { code: g.code, displayName: "Pat", pin: g.pin })).status).toBe(200);
  });
  test("[RST-08] a reset without an in-app request works as before: the next PIN entered becomes the new one", async () => {
    const g = await approvedGroup();
    await adminPlanApply([{ op: "member.resetPin", group: g.gid, name: "Pat" }]);
    const r = await client().post("/api/recover", { code: g.code, displayName: "Pat", pin: "2222" });
    expect(r.status).toBe(200); expect(r.json.pinWasReset).toBe(true);
  });
  test("[RST-09] asking needs a real code and a joined name, with the usual limits; nothing leaks", async () => {
    const g = await approvedGroup();
    expect((await client().post("/api/pin-reset-requests", { code: "ZZZZ-ZZZZ", displayName: "Pat" })).json.error).toBe("invalid_code");
    expect((await client().post("/api/pin-reset-requests", { code: g.code, displayName: "Nobody" })).json.error).toBe("invalid_credentials");
    const lim = client();
    let last = 0;
    for (let i = 0; i < 6; i++) last = (await lim.post("/api/pin-reset-requests", { code: g.code, displayName: "Nobody" })).status;
    expect(last).toBe(429);
  });
  test("[RST-10] pinreset.decline needs protocol 1.2 and an open request", async () => {
    const g = await approvedGroup();
    const a = client(); const h = { "x-admin-key": KEY };
    const old = await a.call("POST", "/api/admin/plan", { protocol: "giftlist-admin/1.1", changeId: `x-${++seq}`, ops: [{ op: "pinreset.decline", group: g.gid, name: "Pat" }] }, { headers: h });
    expect(old.status).toBe(400);
    const none = await a.call("POST", "/api/admin/plan", { protocol: "giftlist-admin/1.2", changeId: `x-${++seq}`, ops: [{ op: "pinreset.decline", group: g.gid, name: "Pat" }] }, { headers: h });
    expect(JSON.stringify(none.json)).toMatch(/no PIN reset request waiting/);
  });
});
