// Preview data for the Sections 2–4 screens (UI_INTERACTION_MAPS §2.0). Until the item and claim
// APIs are built, these screens run on sample data kept in THIS BROWSER only, so every step of the
// mapped workflow can be walked and commented on. Nothing here goes to the server.
//
// The people are the group's real members (from /api/groups/:id/members); the items are samples.
// The rules shown follow the brief: the owner never sees claims on their own items (FR-3.4), hidden
// items aren't shown to people they're hidden from (FR-3.2), fair share (FR-6.3 rule a), 90-day removal.
import * as React from "react";

export type Person = { id: string; displayName: string; joined: boolean; me: boolean };
export type Mode = "exact" | "choice";
export type PItem = {
  id: string; ownerId: string; title: string; mode: Mode; links: string[]; description: string; notes: string;
  visibility: "everyone" | "some"; visibleTo: string[]; starred: boolean;
  status: "active" | "removed" | "lastseason"; removedAt: number | null; updatedAt: number; sample: boolean;
  /** Preview only: the next "I'll get this" finds someone was faster (T-34). */
  race?: boolean;
  /**
   * Off-list gift (TPM comment, PR-008): something a giver tracks for a person that isn't on that
   * person's list. Only `privateFor` (the giver) ever sees it; the person it's for never does.
   */
  privateFor?: string | null;
  /** A photo the owner added (TPM comment, PR-010). Preview: shrunk to a small JPEG kept in this browser. */
  photo?: string | null;
};
/** What the giver bought (TPM comment, PR-009). Only the claimer sees it, like "Bought" (FR-5.5). */
export type PurchaseDetails = { url: string; store: string; order: string; amount: string };
export type PClaim = { itemId: string; claimerId: string; bought: boolean; seenUpdateAt: number; details?: PurchaseDetails };
export type Tombstone = { id: string; claimerId: string; recipientName: string; title: string };
export type PreviewState = { v: 1; items: PItem[]; claims: PClaim[]; tombstones: Tombstone[] };

const KEY = (groupId: string) => `gl-preview-${groupId}`;
const DAY = 86_400_000;
const uid = () => Math.random().toString(36).slice(2, 10);

function load(groupId: string): PreviewState | null {
  try { const v = JSON.parse(localStorage.getItem(KEY(groupId)) ?? "null"); return v?.v === 1 ? v : null; } catch { return null; }
}
function save(groupId: string, s: PreviewState) {
  try { localStorage.setItem(KEY(groupId), JSON.stringify(s)); } catch { /* private mode: keep in memory */ }
}

const SAMPLE_TITLES = [
  ["Sample: Wireless headphones", "Sample: Cookbook", "Sample: Wool scarf", "Sample: Candle set", "Sample: Phone case"],
  ["Sample: Board game", "Sample: Coffee grinder"],
  ["Sample: Running shoes", "Sample: Novel", "Sample: Plant pot"],
  ["Sample: Camera bag", "Sample: Puzzle"],
];

/** A fresh preview: sample items for up to four other people, with a few claims to show every state. */
export function seed(people: Person[], now = Date.now()): PreviewState {
  const me = people.find((p) => p.me)!;
  const others = people.filter((p) => !p.me && p.joined);
  const items: PItem[] = [];
  const claims: PClaim[] = [];
  const mk = (ownerId: string, title: string, over: Partial<PItem> = {}): PItem => {
    const it: PItem = {
      id: uid(), ownerId, title, mode: "exact", links: ["https://example.com/product"], description: "", notes: "",
      visibility: "everyone", visibleTo: [], starred: false, status: "active", removedAt: null, updatedAt: now - 3 * DAY, sample: true, ...over,
    };
    items.push(it);
    return it;
  };
  others.slice(0, 4).forEach((p, i) => {
    SAMPLE_TITLES[i]!.forEach((title, j) => {
      const it = mk(p.id, title, {
        starred: j === 0,
        mode: j === 1 ? "choice" : "exact",
        links: j === 1 ? ["https://example.com/a", "https://example.com/b"] : ["https://example.com/product"],
        notes: j === 0 ? "Sample note: any colour" : "",
      });
      const someoneElse = others.find((o) => o.id !== p.id);
      if (i === 0 && j === 1 && someoneElse) claims.push({ itemId: it.id, claimerId: someoneElse.id, bought: false, seenUpdateAt: now });
      // 5 items, 2 of them mine: picking one more reaches the fair-share threshold (G45).
      if (i === 0 && j >= 3) claims.push({ itemId: it.id, claimerId: me.id, bought: false, seenUpdateAt: now });
      if (i === 1 && j === 0) claims.push({ itemId: it.id, claimerId: me.id, bought: true, seenUpdateAt: now });
      if (i === 2 && j === 0) { claims.push({ itemId: it.id, claimerId: me.id, bought: false, seenUpdateAt: now - 2 * DAY }); it.updatedAt = now - DAY; }
      if (i === 2 && j === 2) it.race = true;
      if (i === 3 && j === 1) { it.status = "removed"; it.removedAt = now - 5 * DAY; claims.push({ itemId: it.id, claimerId: me.id, bought: false, seenUpdateAt: now }); }
    });
  });
  // One of my own items from last year, to show "Last season" (T-29).
  mk(me.id, "Sample: last year's wish", { status: "lastseason" });
  const tombstones: Tombstone[] = others[1] ? [{ id: uid(), claimerId: me.id, recipientName: others[1].displayName, title: "Sample: Old item, deleted for good" }] : [];
  return { v: 1, items, claims, tombstones };
}

/** Days left before a removed item is deleted for good (FR-7.1). */
export const daysLeft = (it: PItem, now = Date.now()) => Math.max(0, 90 - Math.floor((now - (it.removedAt ?? now)) / DAY));

/** Can this person see this item? Owners always; otherwise everyone, or only the people chosen (FR-3.2). */
export const canSee = (it: PItem, viewerId: string) =>
  it.privateFor ? it.privateFor === viewerId
    : it.ownerId === viewerId || it.visibility === "everyone" || it.visibleTo.includes(viewerId);

/** "Adam's", "Christina & Kids'": the possessive used in "{whose} list". */
export const possessive = (name: string) => (/s$/i.test(name) ? `${name}'` : `${name}'s`);

/** Fair-share threshold (TPM, 2026-12-02, G45; replaces FR-6.3's "waiting givers" rule). */
export const FAIR_SHARE = { minItems: 5, minClaims: 3, share: 0.6 } as const;

/**
 * Is a giver getting too much of one person's list? Only when the list has at least 5 items AND the
 * giver is getting at least 3 of them AND at least 60% (5 items → 3, 10 → 6). `extra` = 1 tests a claim
 * about to be made (the warning on "I'll get this"); 0 tests claims already made (the My claims reminder).
 * Counts the person's current items the giver can see; off-list gifts and removed items don't count.
 */
export function fairShare(s: PreviewState, ownerId: string, claimerId: string, extra = 0) {
  const items = s.items.filter((i) => i.ownerId === ownerId && i.status === "active" && !i.privateFor && canSee(i, claimerId));
  const ids = new Set(items.map((i) => i.id));
  const mine = s.claims.filter((c) => c.claimerId === claimerId && ids.has(c.itemId)).length + extra;
  const total = items.length;
  const breach = total >= FAIR_SHARE.minItems && mine >= FAIR_SHARE.minClaims && mine >= FAIR_SHARE.share * total;
  return { breach, mine, total };
}

/** The preview store for one group, as a React hook. */
export function usePreview(groupId: string, people: Person[] | null) {
  const [state, setState] = React.useState<PreviewState | null>(null);
  React.useEffect(() => {
    if (!people) return;
    const existing = load(groupId);
    const s = existing ?? seed(people);
    if (!existing) save(groupId, s);
    setState(s);
  }, [groupId, people]);
  const update = React.useCallback((fn: (s: PreviewState) => PreviewState) => {
    setState((prev) => {
      if (!prev) return prev;
      const next = fn(structuredClone(prev));
      save(groupId, next);
      return next;
    });
  }, [groupId]);
  const reset = React.useCallback(() => {
    if (!people) return;
    const s = seed(people);
    save(groupId, s);
    setState(s);
  }, [groupId, people]);
  return { state, update, reset };
}

export const newId = uid;

/**
 * Shrinks a chosen photo to at most 480 px on its longest side, as a JPEG data URL, so the preview
 * stays small in browser storage (PR-010). The real build will store photos on the server instead.
 */
export async function shrinkPhoto(file: File, max = 480): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = fail; i.src = url; });
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale); canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.8);
  } finally { URL.revokeObjectURL(url); }
}
