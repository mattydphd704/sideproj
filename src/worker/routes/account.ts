// prod-push1 additions (UI_INTERACTION_MAPS §7): the creator adds names, sign out on this device,
// set a new PIN on a signed-in device (§7.4 A), and ask for a PIN reset from a new device (§7.4 B).
// Rule (TPM, S-2): nobody who only has the group code can reset someone else's PIN.
import { Hono, type Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import type { Env } from "../env";
import { ApiError, Errors } from "../lib/errors";
import { newId, newToken, sha256Hex } from "../lib/crypto";
import { normalizeGroupCode } from "../lib/codes";
import * as v from "../lib/validate";
import { memberCookieName } from "../auth/session";
import { bumpGroupVersion, findGroupByCode } from "../services/groups";
import { newPinHash } from "../services/members";
import { bucketKey, hit, peek, LIMITS_RL } from "../services/rateLimit";

export const account = new Hono<{ Bindings: Env }>();
type C = Context<{ Bindings: Env }>;

/** One PIN-reset cookie per browser: it proves "this is the browser that asked". */
export const PIN_RESET_COOKIE = "r_pinreset";
const notFound = () => new ApiError(404, "not_found", "Not found.");
const MAX_NAMES = 20;
const RESET_LIMIT = { max: 5, windowMs: 60 * 60_000 }; // 5 reset requests per network per hour

/** The member this browser is in the group, and its token hash (only its own m_<groupId> cookie). */
async function me(c: C, groupId: string) {
  const token = getCookie(c, memberCookieName(groupId));
  if (!token) throw notFound();
  const tokenHash = await sha256Hex(token);
  const row = await c.env.DB.prepare(
    `SELECT m.id, m.display_name, m.added_by FROM member_tokens t JOIN members m ON m.id = t.member_id
     WHERE t.token_hash = ? AND t.revoked_at IS NULL AND m.status = 'joined' AND m.group_id = ?`,
  ).bind(tokenHash, groupId).first<{ id: string; display_name: string; added_by: string }>();
  if (!row) throw notFound();
  return { ...row, tokenHash };
}

/** §7.2: the group's creator (the approved requester) adds names, saved as "Not joined yet". */
account.post("/api/groups/:gid/people", async (c) => {
  const groupId = c.req.param("gid");
  const m = await me(c, groupId);
  if (m.added_by !== "request") throw notFound(); // only the creator; groups the admin made use the admin protocol
  const body = await v.jsonBody(c.req.raw);
  if (!Array.isArray(body.names)) throw Errors.validation("Names weren't in the expected format.");
  const raw = body.names.map((x) => (typeof x === "string" ? x : ""));
  const filled = raw.map((x, i) => ({ i, s: x.trim() })).filter((x) => x.s);
  if (!filled.length) throw Object.assign(Errors.validation("Enter at least one name."), { field: "names.0" });
  if (filled.length > MAX_NAMES) throw Errors.validation(`Add up to ${MAX_NAMES} names at a time.`);
  const db = c.env.DB;
  const { results: existing } = await db.prepare("SELECT display_name_norm FROM members WHERE group_id = ? AND status <> 'removed'").bind(groupId).all<{ display_name_norm: string }>();
  const taken = new Set(existing.map((x) => x.display_name_norm));
  const seen = new Set<string>();
  const names: string[] = [];
  for (const { i, s } of filled) {
    let name: string;
    try { name = v.displayName(s); } catch (e) { throw Object.assign(e as ApiError, { field: `names.${i}` }); }
    const n = v.normName(name);
    if (taken.has(n)) throw Object.assign(Errors.validation(`${name} is already in this group.`), { field: `names.${i}` });
    if (seen.has(n)) throw Object.assign(Errors.validation(`You've typed ${name} twice.`), { field: `names.${i}` });
    seen.add(n); names.push(name);
  }
  const now = Date.now();
  try {
    await db.batch([
      ...names.map((name) => db.prepare(
        `INSERT INTO members (id, group_id, display_name, display_name_norm, status, added_by, created_at)
         VALUES (?, ?, ?, ?, 'pending', 'admin', ?)`, // "added by an organiser": not joined; each person makes their own PIN (G47)
      ).bind(newId(), groupId, name, v.normName(name), now)),
      bumpGroupVersion(db, groupId),
    ]);
  } catch (e) {
    if (String(e).includes("UNIQUE")) throw Errors.validation("Someone just took one of those names. Check the list and try again.");
    throw e;
  }
  return c.json({ added: names.length }, 201);
});

/** §7.3: sign out of this group on this device only. */
account.post("/api/groups/:gid/sign-out", async (c) => {
  const groupId = c.req.param("gid");
  const m = await me(c, groupId);
  await c.env.DB.prepare("UPDATE member_tokens SET revoked_at = ? WHERE token_hash = ?").bind(Date.now(), m.tokenHash).run();
  deleteCookie(c, memberCookieName(groupId), { path: "/", secure: true });
  return c.json({ ok: true });
});

/** §7.4 A: set a new PIN on a device where you're still signed in. Being signed in is the proof. */
account.post("/api/groups/:gid/pin", async (c) => {
  const groupId = c.req.param("gid");
  const m = await me(c, groupId);
  const body = await v.jsonBody(c.req.raw);
  const pin = v.pin(body.pin);
  const hint = v.pinHint(body.pinHint, pin);
  const { salt, hash } = await newPinHash(c.env.PIN_PEPPER, pin);
  const now = Date.now();
  await c.env.DB.batch([
    c.env.DB.prepare("UPDATE members SET pin_hash = ?, pin_salt = ?, pin_hint = ?, failed_pin_attempts = 0, locked_until = NULL WHERE id = ?").bind(hash, salt, hint, m.id),
    // A reset asked for elsewhere is no longer needed.
    c.env.DB.prepare("UPDATE pin_reset_requests SET status = 'used', decided_at = ? WHERE member_id = ? AND status IN ('pending','approved')").bind(now, m.id),
  ]);
  return c.json({ ok: true });
});

/** Finds the group and the joined member for a code and name, with the same code checks and limits as sign-in. */
async function groupAndMember(c: C, rawCode: unknown, rawName: unknown, now: number) {
  const { DB, PIN_PEPPER } = c.env;
  const ip = c.req.header("cf-connecting-ip") ?? "unknown";
  const ipBucket = await bucketKey(PIN_PEPPER, "ip", ip);
  const wait = await peek(DB, ipBucket, LIMITS_RL.ipFailures, now);
  if (wait) throw Errors.rateLimited(wait);
  const code = normalizeGroupCode(rawCode);
  const group = code ? await findGroupByCode(DB, code) : null;
  if (!group) { await hit(DB, ipBucket, LIMITS_RL.ipFailures, now); throw Errors.invalidCode(); }
  const name = v.displayName(rawName);
  const m = await DB.prepare("SELECT id FROM members WHERE group_id = ? AND display_name_norm = ? AND status = 'joined'")
    .bind(group.id, v.normName(name)).first<{ id: string }>();
  if (!m) { await hit(DB, ipBucket, LIMITS_RL.ipFailures, now); throw Errors.invalidCredentials(); }
  return { group, memberId: m.id };
}

/** §7.4 B: ask the admin for a PIN reset. Tied to this browser; one open request per person. */
account.post("/api/pin-reset-requests", async (c) => {
  const now = Date.now();
  const body = await v.jsonBody(c.req.raw);
  const ip = c.req.header("cf-connecting-ip") ?? "unknown";
  const wait = await hit(c.env.DB, await bucketKey(c.env.PIN_PEPPER, "pinreset", ip), RESET_LIMIT, now);
  if (wait) throw Errors.rateLimited(wait);
  const { group, memberId } = await groupAndMember(c, body.code, body.displayName, now);
  const db = c.env.DB;
  const open = await db.prepare("SELECT id, token_hash FROM pin_reset_requests WHERE member_id = ? AND status IN ('pending','approved')").bind(memberId).first<{ id: string; token_hash: string }>();
  if (open) {
    const mine = getCookie(c, PIN_RESET_COOKIE);
    // Already asked (from here or elsewhere): never move an open request to another browser.
    return c.json({ status: "already", fromThisDevice: !!mine && (await sha256Hex(mine)) === open.token_hash });
  }
  const token = newToken();
  try {
    await db.prepare("INSERT INTO pin_reset_requests (id, group_id, member_id, token_hash, created_at) VALUES (?, ?, ?, ?, ?)")
      .bind(newId(), group.id, memberId, await sha256Hex(token), now).run();
  } catch (e) {
    if (String(e).includes("UNIQUE")) return c.json({ status: "already", fromThisDevice: false });
    throw e;
  }
  setCookie(c, PIN_RESET_COOKIE, token, { httpOnly: true, secure: true, sameSite: "Lax", path: "/", maxAge: 30 * 24 * 3600 });
  return c.json({ status: "sent" }, 201);
});

/**
 * What this browser's own request for this person looks like: none, pending, approved (create a new PIN
 * here) or declined. Another browser always gets "none", so nothing leaks about other people's requests.
 */
account.post("/api/pin-reset-requests/status", async (c) => {
  const now = Date.now();
  const body = await v.jsonBody(c.req.raw);
  const token = getCookie(c, PIN_RESET_COOKIE);
  if (!token) return c.json({ status: "none" });
  const { memberId } = await groupAndMember(c, body.code, body.displayName, now);
  const r = await c.env.DB.prepare(
    "SELECT status FROM pin_reset_requests WHERE member_id = ? AND token_hash = ? ORDER BY created_at DESC LIMIT 1",
  ).bind(memberId, await sha256Hex(token)).first<{ status: string }>();
  return c.json({ status: r && r.status !== "used" ? r.status : "none" });
});
