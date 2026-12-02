// Item input checks and the fair-share rule, shared by the Worker (routes/lists.ts) and the clickable
// prototype's pretend server, so both refuse exactly the same things with the same words (G6–G8, G17, G51, G45).
import { LIMITS } from "../../shared/limits";
import { ApiError, Errors } from "./errors";

const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

/** A validation error about one field of the item form; the field name travels with the response. */
export const fieldError = (field: string, message: string) => Object.assign(new ApiError(400, "validation", message), { field });

export const LINK_MESSAGE = "That link doesn't look right. Paste the full address, starting with https://";

export function title(raw: unknown) {
  if (typeof raw !== "string" || !raw.trim()) throw fieldError("title", "Enter what it is.");
  const s = raw.trim().replace(/\s+/g, " ");
  if (s.length > LIMITS.itemTitleMax) throw fieldError("title", `Keep it to ${LIMITS.itemTitleMax} characters.`);
  if (CONTROL.test(s)) throw fieldError("title", "That name has characters we can't use.");
  return s;
}

export function notes(raw: unknown) {
  if (raw === undefined || raw === null) return null;
  if (typeof raw !== "string") throw fieldError("notes", "That description wasn't in the expected format.");
  const s = raw.trim();
  if (!s) return null;
  if (s.length > LIMITS.itemNotesMax) throw fieldError("notes", `Keep it to ${LIMITS.itemNotesMax} characters.`);
  return s;
}

export function mode(raw: unknown): "exact" | "choice" {
  if (raw === undefined || raw === "exact") return "exact";
  if (raw === "choice") return "choice";
  throw Errors.validation("The item type wasn't in the expected format.");
}

/** Links are optional (G51); exact = at most 1, something like this = at most 5 (G8); http(s) only (G17). */
export function links(raw: unknown, m: "exact" | "choice") {
  if (raw === undefined || raw === null) return [];
  if (!Array.isArray(raw)) throw fieldError("links", LINK_MESSAGE);
  const list = raw.map((x) => (typeof x === "string" ? x.trim() : "")).filter(Boolean);
  const max = m === "exact" ? LIMITS.exactProductLinks : LIMITS.giversChoiceMaxLinks;
  if (list.length > max) {
    throw fieldError("links", m === "exact" ? "\"This exact item\" can have 1 link." : "\"Something like this\" can have up to 5 links.");
  }
  for (const u of list) {
    let ok = false;
    try { const p = new URL(u); ok = (p.protocol === "https:" || p.protocol === "http:") && p.hostname.includes("."); } catch {}
    if (!ok || u.length > LIMITS.urlMax) throw fieldError("links", LINK_MESSAGE);
  }
  return list;
}

/** Fair-share threshold (G45, brief FR-6.3): 5+ items, and 3+ and 60%+ of them yours. */
export const FAIR_SHARE = { minItems: 5, minClaims: 3, share: 0.6 } as const;
export const fairShareHolds = (mine: number, total: number) =>
  total >= FAIR_SHARE.minItems && mine >= FAIR_SHARE.minClaims && mine / total >= FAIR_SHARE.share;
