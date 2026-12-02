// Review comments on the dev app (docs/DEV_REVIEW.md §3, G40). The TPM taps a part of a screen
// and leaves a change, question or bug; the engineer resolves it through the admin protocol
// (comment.resolve); the TPM confirms or re-opens it here.
//
// Fail closed: these endpoints answer 404, exactly like an unknown path, unless REVIEW_TOOL is
// "on" and the environment isn't prod. Only wrangler.dev.jsonc switches it on.
import { Hono, type Context, type MiddlewareHandler } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import type { Env } from "../env";
import { newId, newToken, sha256Hex } from "../lib/crypto";
import { ApiError, Errors } from "../lib/errors";
import * as v from "../lib/validate";
import { bucketKey, hit } from "../services/rateLimit";
import { membershipsFromCookies } from "../auth/session";

const REVIEWER_COOKIE = "rv";
const POST_LIMIT = { max: 60, windowMs: 60 * 60_000 }; // comments per network per hour
export const NOTE_MAX = 1000;

export const reviewEnabled = (env: Env) => env.REVIEW_TOOL === "on" && env.APP_ENV !== "prod";

const requireEnabled: MiddlewareHandler<{ Bindings: Env }> = async (c, next) => {
  if (!reviewEnabled(c.env)) return c.json({ error: "not_found", message: "Not found." }, 404);
  await next();
};

export const review = new Hono<{ Bindings: Env }>();
review.use("/api/review/*", requireEnabled);

const notFound = () => new ApiError(404, "not_found", "That comment wasn't found.");
const text = (x: unknown, max: number, where: string, required = true) => {
  if (x === undefined || x === null || x === "") {
    if (required) throw Errors.validation(`${where} is required.`);
    return null;
  }
  if (typeof x !== "string") throw Errors.validation(`${where} must be text.`);
  const s = x.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim();
  if (required && !s) throw Errors.validation(`${where} is required.`);
  return s.slice(0, max);
};
/** Group codes never get stored: /j/<code> becomes /j/<code>. Query strings are dropped. */
export const redactReviewPath = (p: string) => {
  const [path, qs = ""] = p.split("?");
  // Keep only which pop-up and item the comment was on (so "Review changes" can reopen it); drop anything else.
  const keep = new URLSearchParams();
  for (const [k, v] of new URLSearchParams(qs)) if ((k === "sheet" || k === "item") && /^[\w-]{1,40}$/.test(v)) keep.set(k, v);
  const q = keep.toString();
  return `${path!.replace(/^\/j\/[^/]+/, "/j/<code>")}${q ? `?${q}` : ""}`.slice(0, 300);
};

async function reviewerHash(c: Context, create: boolean) {
  let token = getCookie(c, REVIEWER_COOKIE);
  if (!token && create) {
    token = newToken();
    setCookie(c, REVIEWER_COOKIE, token, { httpOnly: true, secure: true, sameSite: "Lax", path: "/", maxAge: 400 * 24 * 3600 });
  }
  return token ? sha256Hex(token) : null;
}

/** "Mine": comments sent from this browser, or by any group member this browser is signed in as. */
async function mine(c: Context<{ Bindings: Env }>) {
  const hash = await reviewerHash(c, false);
  const memberIds = (await membershipsFromCookies(c, c.env.DB)).map((m) => m.memberId);
  return { hash, memberIds };
}
async function findMine(c: Context<{ Bindings: Env }>, id: string) {
  const { hash, memberIds } = await mine(c);
  const row = await c.env.DB.prepare("SELECT * FROM review_comments WHERE id = ?").bind(id).first<CommentRow>();
  if (!row || !(row.author_token_hash === hash || (row.author_member_id && memberIds.includes(row.author_member_id)))) throw notFound();
  return row;
}

export type CommentRow = {
  id: string; kind: string; scope: string; screen_key: string; screen_label: string; path: string; element: string;
  copy_id: string | null; note: string; status: "open" | "done" | "wontfix"; resolution: string | null;
  resolved_at: number | null; confirmed_at: number | null; reopened_count: number; author_token_hash: string;
  author_member_id: string | null; author_name: string | null; viewport: string | null; app_version: string | null;
  created_at: number; updated_at: number;
};

/** What the reviewer sees: "recheck" = resolved by the engineer, waiting for the TPM to confirm. */
export const reviewState = (r: CommentRow) => (r.status === "open" ? "open" : r.confirmed_at ? "confirmed" : "recheck");
export const commentView = (r: CommentRow) => ({
  id: r.id, kind: r.kind, scope: r.scope, screenKey: r.screen_key, screen: r.screen_label, path: r.path, element: r.element,
  copyId: r.copy_id, note: r.note, status: r.status, state: reviewState(r), resolution: r.resolution,
  author: r.author_name, reopened: r.reopened_count, viewport: r.viewport, appVersion: r.app_version,
  createdAt: new Date(r.created_at).toISOString(), updatedAt: new Date(r.updated_at).toISOString(),
  resolvedAt: r.resolved_at ? new Date(r.resolved_at).toISOString() : null,
});

/** Lets the app know whether to show the Comment button. */
review.get("/api/review/config", (c) => c.json({ enabled: true, noteMax: NOTE_MAX }));

/** Leave a comment. */
review.post("/api/review/comments", async (c) => {
  const now = Date.now();
  const b = await v.jsonBody(c.req.raw);
  const kind = b.kind, scope = b.scope;
  if (kind !== "change" && kind !== "question" && kind !== "bug") throw Errors.validation("kind must be change, question or bug.");
  if (scope !== "here" && scope !== "screen" && scope !== "all") throw Errors.validation("scope must be here, screen or all.");
  const note = text(b.note, NOTE_MAX + 1, "Your comment")!;
  if (note.length > NOTE_MAX) throw Errors.validation(`Comments can be up to ${NOTE_MAX} characters.`);
  const row = {
    screenKey: text(b.screenKey, 40, "screenKey")!, screenLabel: text(b.screenLabel, 100, "screenLabel")!,
    path: redactReviewPath(text(b.path, 2000, "path")!), element: text(b.element, 140, "element")!,
    copyId: text(b.copyId, 40, "copyId", false), viewport: text(b.viewport, 20, "viewport", false), appVersion: text(b.appVersion, 40, "appVersion", false),
  };
  const wait = await hit(c.env.DB, await bucketKey(c.env.PIN_PEPPER, "review", c.req.header("cf-connecting-ip") ?? "unknown"), POST_LIMIT, now);
  if (wait) throw Errors.rateLimited(wait);
  const hash = (await reviewerHash(c, true))!;
  // Who sent it: the member signed in to the group on screen, or else the first group this browser is in.
  const memberships = await membershipsFromCookies(c, c.env.DB, now);
  const onScreen = row.path.match(/^\/g\/([^/]+)/)?.[1];
  const author = memberships.find((m) => m.groupId === onScreen) ?? memberships[0] ?? null;
  const id = newId();
  await c.env.DB.prepare(
    `INSERT INTO review_comments (id, kind, scope, screen_key, screen_label, path, element, copy_id, note, author_token_hash,
       author_member_id, author_name, viewport, app_version, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).bind(id, kind, scope, row.screenKey, row.screenLabel, row.path, row.element, row.copyId, note, hash,
    author?.memberId ?? null, author?.displayName ?? null, row.viewport, row.appVersion, now, now).run();
  const saved = await c.env.DB.prepare("SELECT * FROM review_comments WHERE id = ?").bind(id).first<CommentRow>();
  return c.json({ comment: commentView(saved!) }, 201);
});

/** My comments, newest first. */
review.get("/api/review/comments", async (c) => {
  const { hash, memberIds } = await mine(c);
  if (!hash && !memberIds.length) return c.json({ comments: [] });
  const ids = memberIds.slice(0, 50);
  const { results } = await c.env.DB.prepare(
    `SELECT * FROM review_comments WHERE author_token_hash = ?${ids.length ? ` OR author_member_id IN (${ids.map(() => "?").join(",")})` : ""}
     ORDER BY created_at DESC LIMIT 200`,
  ).bind(hash ?? "", ...ids).all<CommentRow>();
  return c.json({ comments: results.map(commentView) });
});

/** The fix (or "won't fix") is right: close it for good. */
review.post("/api/review/comments/:id/confirm", async (c) => {
  const row = await findMine(c, c.req.param("id"));
  if (reviewState(row) !== "recheck") throw new ApiError(409, "not_waiting", "This comment isn't waiting for you to check it.");
  const now = Date.now();
  await c.env.DB.prepare("UPDATE review_comments SET confirmed_at = ?, updated_at = ? WHERE id = ? AND status <> 'open' AND confirmed_at IS NULL").bind(now, now, row.id).run();
  return c.json({ comment: commentView((await c.env.DB.prepare("SELECT * FROM review_comments WHERE id = ?").bind(row.id).first<CommentRow>())!) });
});

/** Still not right: re-open it, keeping the history in the note. */
review.post("/api/review/comments/:id/reopen", async (c) => {
  const row = await findMine(c, c.req.param("id"));
  if (row.status === "open") throw new ApiError(409, "already_open", "This comment is already open.");
  const b = await v.jsonBody(c.req.raw);
  const more = text(b.note, NOTE_MAX + 1, "Your comment")!;
  if (more.length > NOTE_MAX) throw Errors.validation(`Comments can be up to ${NOTE_MAX} characters.`);
  const now = Date.now();
  const history = `${row.note}\n\n— ${row.status === "done" ? "Done" : "Won't fix"}: ${row.resolution}\n— Re-opened: ${more}`.slice(-4000);
  await c.env.DB.prepare(
    `UPDATE review_comments SET status = 'open', note = ?, resolution = NULL, resolved_at = NULL, confirmed_at = NULL,
       reopened_count = reopened_count + 1, updated_at = ? WHERE id = ?`,
  ).bind(history, now, row.id).run();
  return c.json({ comment: commentView((await c.env.DB.prepare("SELECT * FROM review_comments WHERE id = ?").bind(row.id).first<CommentRow>())!) });
});

/** Delete one of my comments while it's still open (a mistake, or a duplicate). */
review.delete("/api/review/comments/:id", async (c) => {
  const row = await findMine(c, c.req.param("id"));
  if (row.status !== "open") throw new ApiError(409, "not_open", "Only open comments can be deleted.");
  await c.env.DB.prepare("DELETE FROM review_comments WHERE id = ? AND status = 'open'").bind(row.id).run();
  return c.json({ deleted: true });
});
