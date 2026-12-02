// GRP-08: on Cloudflare dev the preview starts empty and drops sample data saved by earlier versions
// (TPM, 2026-12-02: "clear all test data"); locally and in the prototype the samples stay for tests.
import { describe, expect, it } from "vitest";
import { seed, withoutSamples, type Person } from "../../src/web/preview/store";

const people: Person[] = [
  { id: "me", displayName: "Pat", joined: true, me: true },
  { id: "a", displayName: "Ann", joined: true, me: false },
  { id: "b", displayName: "Ben", joined: true, me: false },
] as Person[];

describe("[GRP-08] preview sample data", () => {
  it("with samples off, a fresh preview has no items, claims or notes", () => {
    expect(seed(people, Date.now(), false)).toEqual({ v: 1, items: [], claims: [], tombstones: [] });
  });
  it("with samples on, every other person gets a sample list", () => {
    const s = seed(people, Date.now(), true);
    expect(s.items.filter((i) => i.ownerId === "a").length).toBeGreaterThan(0);
    expect(s.items.every((i) => i.sample)).toBe(true);
  });
  it("removes saved samples and anything about them, and keeps what people added", () => {
    const s = seed(people, Date.now(), true);
    const mine = { ...s.items[0]!, id: "real-1", sample: false, ownerId: "me", title: "Griddle" };
    const state = { ...s, items: [...s.items, mine], claims: [...s.claims, { itemId: "real-1", claimerId: "a", bought: false, seenUpdateAt: 0 }],
      tombstones: [...s.tombstones, { id: "t1", claimerId: "me", recipientName: "Ann", title: "Old lamp" }] };
    const clean = withoutSamples(state);
    expect(clean.items.map((i) => i.id)).toEqual(["real-1"]);
    expect(clean.claims.map((c) => c.itemId)).toEqual(["real-1"]);
    expect(clean.tombstones.map((t) => t.title)).toEqual(["Old lamp"]);
  });
});
