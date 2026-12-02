// Dev review comments (TEST_PLAN §2.10a, docs/DEV_REVIEW.md, G40).
import { afterAll, beforeAll, expect, test } from "vitest";
import { freshDb } from "../helpers/db";
import { Client, makeEnv } from "../helpers/api";
import * as fx from "../helpers/fixtures";
import type { Env } from "../../src/worker/env";

const KEY = "test-admin-key-0123456789abcdef-0123456789";
let db: D1Database; let dispose: () => Promise<void>; let env: Env;
beforeAll(async () => { ({ db, dispose } = await freshDb()); env = makeEnv(db, { ADMIN_KEY: KEY, APP_ENV: "dev", REVIEW_TOOL: "on" }); });
afterAll(async () => { await dispose(); });

const comment = (over: Record<string, unknown> = {}) => ({
  kind: "change", scope: "here", screenKey: "join", screenLabel: "Join Smith Family", path: "/j/SMTH-2345?x=1",
  element: "Join Smith Family", copyId: "C-JOIN-14", note: "Make this button say Join", viewport: "412x915", appVersion: "abc1234", ...over,
});
const adminCall = (method: string, path: string, body?: unknown, e: Env = env) => new Client(e).call(method, path, body, { headers: { "x-admin-key": KEY } });
let seq = 0;
async function resolve(id: string, status: "done" | "wontfix", resolution: string) {
  const changeId = `resolve-${++seq}`;
  const p = await adminCall("POST", "/api/admin/plan", { protocol: "giftlist-admin/1.1", changeId, ops: [{ op: "comment.resolve", commentId: id, status, resolution }] });
  expect(p.status, JSON.stringify(p.json)).toBe(200);
  return { plan: p.json, apply: () => adminCall("POST", "/api/admin/apply", { changeId, planId: p.json.planId }) };
}

test("[REV-01] the comment tool is off unless switched on, and never on prod", async () => {
  for (const over of [{ REVIEW_TOOL: undefined, APP_ENV: "dev" }, { REVIEW_TOOL: "on", APP_ENV: "prod" }, { REVIEW_TOOL: "yes", APP_ENV: "dev" }]) {
    const off = new Client(makeEnv(db, over));
    expect((await off.get("/api/review/config")).status, JSON.stringify(over)).toBe(404);
    const r = await off.post("/api/review/comments", comment());
    expect(r.status).toBe(404);
    expect(r.json.error).toBe("not_found"); // looks exactly like an unknown path
  }
  expect((await new Client(env).get("/api/review/config")).json.enabled).toBe(true);
});

test("[REV-02] a comment is saved with what was tapped; the group code is removed from the address; the CSRF rule applies", async () => {
  const c = new Client(env);
  const r = await c.post("/api/review/comments", comment());
  expect(r.status).toBe(201);
  expect(r.json.comment).toMatchObject({ kind: "change", scope: "here", state: "open", path: "/j/<code>", copyId: "C-JOIN-14", element: "Join Smith Family" });
  expect(c.cookies.has("rv")).toBe(true);
  // Which pop-up and item it was on are kept (for "Review changes"); anything else in the address is dropped.
  const sheet = await c.post("/api/review/comments", comment({ path: "/g/abc/everyone?sheet=item&item=x1y2&code=K7QM4XTR&token=zzz" }));
  expect(sheet.json.comment.path).toBe("/g/abc/everyone?sheet=item&item=x1y2");
  const row = await db.prepare("SELECT * FROM review_comments WHERE id = ?").bind(r.json.comment.id).first<any>();
  expect(JSON.stringify(row)).not.toContain("SMTH");
  expect(row.author_token_hash).not.toBe(c.cookies.get("rv"));
  for (const bad of [{ kind: "idea" }, { scope: "everywhere" }, { note: "" }, { note: "x".repeat(1001) }, { element: "" }]) {
    expect((await c.post("/api/review/comments", comment(bad))).status, JSON.stringify(bad)).toBe(400);
  }
  expect((await c.post("/api/review/comments", comment(), { csrf: false })).status).toBe(403);
});

test("[REV-03] My comments shows only mine; a signed-in member sees theirs from any browser, with their name", async () => {
  const gid = await fx.group(db, { name: "Review Family", group_code: "REVW2345" });
  const phone = new Client(env);
  expect((await phone.post("/api/join", { code: "REVW2345", displayName: "Pat", pin: "1357" })).status).toBe(201);
  const sent = await phone.post("/api/review/comments", comment({ path: `/g/${gid}`, screenKey: "group", screenLabel: "Review Family" }));
  expect(sent.json.comment.author).toBe("Pat");
  const stranger = new Client(env);
  await stranger.post("/api/review/comments", comment({ note: "stranger's note" }));
  const mine = (await phone.get("/api/review/comments")).json.comments.map((x: any) => x.note);
  expect(mine).toEqual(["Make this button say Join"]);
  // Pat signs in on a laptop: the comment from the phone is there too.
  const laptop = new Client(env);
  expect((await laptop.post("/api/recover", { code: "REVW2345", displayName: "Pat", pin: "1357" })).status).toBe(200);
  expect((await laptop.get("/api/review/comments")).json.comments.map((x: any) => x.id)).toContain(sent.json.comment.id);
  expect((await new Client(env).get("/api/review/comments")).json.comments).toEqual([]);
});

test("[REV-04] the engineer resolves through the admin protocol (1.1); the reviewer sees Re-check, then confirms", async () => {
  const c = new Client(env);
  const { json } = await c.post("/api/review/comments", comment({ note: "Too much space under the title" }));
  const id = json.comment.id;
  const listed = await adminCall("GET", "/api/admin/comments?status=open");
  expect(listed.json.comments.map((x: any) => x.id)).toContain(id);
  expect((await new Client(env).get("/api/admin/comments")).status).toBe(401);
  // 1.0 change sets can't use comment.resolve.
  const old = await adminCall("POST", "/api/admin/plan", { protocol: "giftlist-admin/1", changeId: "old-proto", ops: [{ op: "comment.resolve", commentId: id, status: "done", resolution: "x" }] });
  expect(old.status).toBe(400);
  const { plan, apply } = await resolve(id, "done", "Spacing reduced to 8 px");
  expect(plan.steps[0].summary).toContain('Resolve comment on Join Smith Family ("Too much space under the title") as Done: Spacing reduced to 8 px');
  expect((await apply()).status).toBe(200);
  let mine = (await c.get("/api/review/comments")).json.comments.find((x: any) => x.id === id);
  expect(mine).toMatchObject({ state: "recheck", status: "done", resolution: "Spacing reduced to 8 px" });
  expect((await adminCall("GET", "/api/admin/comments?status=recheck")).json.comments.map((x: any) => x.id)).toContain(id);
  expect((await c.post(`/api/review/comments/${id}/confirm`, {})).status).toBe(200);
  mine = (await c.get("/api/review/comments")).json.comments.find((x: any) => x.id === id);
  expect(mine.state).toBe("confirmed");
  expect((await c.post(`/api/review/comments/${id}/confirm`, {})).status).toBe(409);
  // Someone else can't confirm my comment.
  expect((await new Client(env).post(`/api/review/comments/${id}/confirm`, {})).status).toBe(404);
});

test("[REV-05] Still not right re-opens with the history kept; a plan made before the re-open is stale", async () => {
  const c = new Client(env);
  const id = (await c.post("/api/review/comments", comment({ kind: "bug", note: "Button does nothing" }))).json.comment.id;
  await (await resolve(id, "wontfix", "Works as designed")).apply();
  const r = await c.post(`/api/review/comments/${id}/reopen`, { note: "It really does nothing on my phone" });
  expect(r.status).toBe(200);
  expect(r.json.comment).toMatchObject({ state: "open", status: "open", resolution: null, reopened: 1 });
  expect(r.json.comment.note).toBe("Button does nothing\n\n— Won't fix: Works as designed\n— Re-opened: It really does nothing on my phone");
  expect((await c.post(`/api/review/comments/${id}/reopen`, { note: "again" })).status).toBe(409);
  // Plan a resolution, then the comment changes (deleted and re-sent is not possible; re-open after resolve is): stale.
  const { apply } = await resolve(id, "done", "Fixed the click handler");
  await db.prepare("UPDATE review_comments SET updated_at = updated_at + 1 WHERE id = ?").bind(id).run(); // e.g. edited in between
  const stale = await apply();
  expect(stale.status).toBe(409);
  expect(stale.json.error).toBe("plan_stale");
});

test("[REV-06] only open comments of mine can be deleted", async () => {
  const c = new Client(env);
  const a = (await c.post("/api/review/comments", comment({ note: "duplicate" }))).json.comment.id;
  expect((await new Client(env).call("DELETE", `/api/review/comments/${a}`)).status).toBe(404);
  expect((await c.call("DELETE", `/api/review/comments/${a}`)).status).toBe(200);
  const b = (await c.post("/api/review/comments", comment({ note: "keep" }))).json.comment.id;
  await (await resolve(b, "done", "Done")).apply();
  expect((await c.call("DELETE", `/api/review/comments/${b}`)).status).toBe(409);
});

test("[REV-07] comments are rate-limited per network", async () => {
  const c = new Client(env, "10.77.0.1");
  let last = 0;
  for (let i = 0; i < 61; i++) last = (await c.post("/api/review/comments", comment({ note: `n${i}` }))).status;
  expect(last).toBe(429);
});
