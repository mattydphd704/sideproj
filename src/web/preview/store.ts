// Preview data for the Sections 2–4 screens (UI_INTERACTION_MAPS §2.0). Until the item and claim
// APIs are built, these screens run on sample data kept in THIS BROWSER only, so every step of the
// mapped workflow can be walked and commented on. Nothing here goes to the server.
//
// The people are the group's real members (from /api/groups/:id/members); the items are samples.
// The rules shown follow the brief: the owner never sees claims on their own items (FR-3.4), hidden
// items aren't shown to people they're hidden from (FR-3.2), fair share (FR-6.3, G45), no automatic deletion (G55).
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
  try {
    const v = JSON.parse(localStorage.getItem(KEY(groupId)) ?? "null");
    if (v?.v !== 1) return null;
    return __PREVIEW_SAMPLES__ ? v : withoutSamples(v);
  } catch { return null; }
}

/** Removes sample items (and claims and notes about them) saved by an earlier version; keeps what people added. */
export function withoutSamples(s: PreviewState): PreviewState {
  const items = s.items.filter((i) => !i.sample);
  const ids = new Set(items.map((i) => i.id));
  return { ...s, items, claims: s.claims.filter((c) => ids.has(c.itemId)), tombstones: s.tombstones.filter((t) => !t.title.startsWith("Sample: ")) };
}
function save(groupId: string, s: PreviewState) {
  try { localStorage.setItem(KEY(groupId), JSON.stringify(s)); } catch { /* private mode: keep in memory */ }
}

/**
 * A sample photo: a generated picture with the item's name, clearly marked "Sample photo". It's an
 * inline SVG, so nothing is fetched from anywhere (TPM request: lists with photo placeholders).
 */
export function samplePhoto(label: string, hue: number) {
  const esc = (x: string) => x.replace(/[<>&"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="360" viewBox="0 0 480 360">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue},70%,86%)"/><stop offset="1" stop-color="hsl(${(hue + 40) % 360},65%,70%)"/></linearGradient></defs>
<rect width="480" height="360" fill="url(#g)"/>
<g fill="none" stroke="hsl(${hue},45%,30%)" stroke-width="10" stroke-linejoin="round" opacity=".55">
<rect x="180" y="110" width="120" height="100" rx="8"/><path d="M170 110h140v-26H170zM240 84v126M240 84c-30-40-60-10-30 0M240 84c30-40 60-10 30 0"/></g>
<text x="240" y="262" text-anchor="middle" font-family="system-ui,sans-serif" font-size="26" font-weight="700" fill="hsl(${hue},45%,22%)">${esc(label)}</text>
<text x="240" y="300" text-anchor="middle" font-family="system-ui,sans-serif" font-size="16" fill="hsl(${hue},40%,28%)">Sample photo</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** Working links: real store search pages (no made-up product pages). */
const shop = {
  amazon: (q: string) => `https://www.amazon.com/s?k=${encodeURIComponent(q)}`,
  target: (q: string) => `https://www.target.com/s?searchTerm=${encodeURIComponent(q)}`,
  rei: (q: string) => `https://www.rei.com/search?q=${encodeURIComponent(q)}`,
  etsy: (q: string) => `https://www.etsy.com/search?q=${encodeURIComponent(q)}`,
  bestbuy: (q: string) => `https://www.bestbuy.com/site/searchpage.jsp?st=${encodeURIComponent(q)}`,
};

type SampleItem = Partial<PItem> & { title: string; photoHue?: number };
/**
 * Sample lists, one per person (in name order). Lists 1–4 also carry the states the walkthrough tests
 * rely on (fair share, claimed by others, updated, removed, someone faster); lists 5–7 add variety:
 * photos and no photos, both item types, several links, description only, "only these people".
 */
const LISTS: SampleItem[][] = [
  [
    { title: "Sample: Wireless headphones", starred: true, notes: "Sample note: any colour", links: [shop.bestbuy("wireless headphones")], photoHue: 210 },
    { title: "Sample: Cookbook", mode: "choice", links: [shop.amazon("cookbook vegetarian"), shop.target("cookbook")] },
    { title: "Sample: Wool scarf", links: [shop.etsy("wool scarf")], photoHue: 15 },
    { title: "Sample: Candle set", links: [shop.target("candle set")], photoHue: 45 },
    { title: "Sample: Phone case", links: [shop.amazon("phone case")] },
  ],
  [
    { title: "Sample: Board game", starred: true, links: [shop.target("board game")], photoHue: 140 },
    { title: "Sample: Coffee grinder", links: [shop.amazon("burr coffee grinder")], photoHue: 25 },
  ],
  [
    { title: "Sample: Running shoes", starred: true, links: [shop.rei("running shoes")], notes: "Size 9", photoHue: 190 },
    { title: "Sample: Novel", mode: "choice", links: [shop.amazon("bestselling novel"), shop.target("novel"), shop.etsy("signed book")] },
    { title: "Sample: Plant pot", links: [shop.etsy("ceramic plant pot")], photoHue: 100 },
  ],
  [
    { title: "Sample: Camera bag", links: [shop.bestbuy("camera bag")], photoHue: 260 },
    { title: "Sample: Puzzle", links: [shop.target("1000 piece puzzle")] },
  ],
  [
    { title: "Sample: Hiking backpack", starred: true, links: [shop.rei("hiking backpack 30L")], notes: "30 litres or so", photoHue: 120 },
    { title: "Sample: Trail snacks", mode: "choice", links: [shop.rei("trail snacks"), shop.amazon("trail mix")] },
    { title: "Sample: Water bottle", links: [shop.rei("insulated water bottle")], photoHue: 195 },
    { title: "Sample: Headlamp", links: [shop.rei("headlamp")] },
  ],
  [
    { title: "Sample: Watercolor paint set", starred: true, mode: "choice", links: [shop.amazon("watercolor paint set"), shop.etsy("watercolor palette"), shop.target("watercolor set")], photoHue: 300 },
    { title: "Sample: Sketchbook", links: [shop.amazon("sketchbook a5")], photoHue: 35 },
    { title: "Sample: Art print", links: [], description: "Any small framed print of the coast" },
    { title: "Sample: Tote bag", links: [shop.etsy("canvas tote bag")], visibility: "some", photoHue: 170 },
  ],
  [
    { title: "Sample: Bluetooth speaker", starred: true, links: [shop.bestbuy("bluetooth speaker")], photoHue: 230 },
    { title: "Sample: Throw blanket", mode: "choice", links: [shop.target("throw blanket"), shop.etsy("knit throw")], photoHue: 350 },
    { title: "Sample: Mystery novels", links: [shop.amazon("mystery novel box set")] },
    { title: "Sample: Coffee mug", links: [shop.etsy("handmade coffee mug")], photoHue: 20 },
    { title: "Sample: Bookshop gift card", links: [], description: "Any local bookshop" },
    { title: "Sample: Plant stand", links: [shop.target("plant stand")] },
  ],
];

/** A fresh preview: a sample list for every other joined person, with claims that show every state. */
export function seed(people: Person[], now = Date.now(), samples = __PREVIEW_SAMPLES__): PreviewState {
  if (!samples) return { v: 1, items: [], claims: [], tombstones: [] };
  const me = people.find((p) => p.me)!;
  const others = people.filter((p) => !p.me && p.joined);
  const items: PItem[] = [];
  const claims: PClaim[] = [];
  const mk = (ownerId: string, x: SampleItem): PItem => {
    const { photoHue, ...rest } = x;
    const it: PItem = {
      id: uid(), ownerId, mode: "exact", links: [], description: "", notes: "", visibility: "everyone", visibleTo: [],
      starred: false, status: "active", removedAt: null, updatedAt: now - 3 * DAY, sample: true,
      photo: photoHue === undefined ? null : samplePhoto(x.title.replace(/^Sample: /, ""), photoHue), ...rest,
    };
    items.push(it);
    return it;
  };
  const claim = (it: PItem, claimerId: string, over: Partial<PClaim> = {}) => claims.push({ itemId: it.id, claimerId, bought: false, seenUpdateAt: now, ...over });
  others.forEach((p, i) => {
    const list = LISTS[i % LISTS.length]!.map((x) => mk(p.id, x));
    const someoneElse = others.find((o) => o.id !== p.id);
    const another = others.find((o) => o.id !== p.id && o.id !== someoneElse?.id);
    if (i % LISTS.length === 0) {
      if (someoneElse) claim(list[1]!, someoneElse.id);            // someone else is getting the cookbook
      claim(list[3]!, me.id); claim(list[4]!, me.id);               // 2 of 5 mine: one more reaches fair share (G45)
    }
    if (i % LISTS.length === 1) claim(list[0]!, me.id, { bought: true }); // bought
    if (i % LISTS.length === 2) { claim(list[0]!, me.id, { seenUpdateAt: now - 2 * DAY }); list[0]!.updatedAt = now - DAY; list[2]!.race = true; }
    if (i % LISTS.length === 3) { list[1]!.status = "removed"; list[1]!.removedAt = now - 5 * DAY; claim(list[1]!, me.id); }
    if (i % LISTS.length === 5) list[3]!.visibleTo = [me.id, ...(someoneElse ? [someoneElse.id] : [])]; // "only these people", including me
    if (i % LISTS.length === 6) { if (someoneElse) claim(list[2]!, someoneElse.id); if (another) claim(list[5]!, another.id); }
  });
  // One of my own items from last year, to show "Last season" (T-29).
  mk(me.id, { title: "Sample: last year's wish", status: "lastseason", links: [shop.amazon("gift idea")] });
  const tombstones: Tombstone[] = others[1] ? [{ id: uid(), claimerId: me.id, recipientName: others[1].displayName, title: "Sample: Old item, deleted for good" }] : [];
  return { v: 1, items, claims, tombstones };
}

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
