// Fills a DEV test group with made-up people's sample items through the normal app API (dev only).
// The group and its "not joined yet" names are created first with an approved admin change set.
// Usage: NODE_USE_ENV_PROXY=1 node scripts/seed-dev-test.mjs <GROUP-CODE>
// Never for real data (G38): only groups whose people are all made up. Refuses any host but dev.
const BASE = "https://giftlist-dev.mcjdonovan.workers.dev";
const TEST_PIN = "2468"; // dev-only test PIN (G41); the prod server refuses shortcuts like this anyway (G47)
const code = process.argv[2];
if (!code) { console.error("Usage: node scripts/seed-dev-test.mjs <GROUP-CODE>"); process.exit(1); }

const LISTS = {
  "Alex Test": [
    { title: "Wireless headphones", starred: true, links: ["https://www.example.com/headphones"], notes: "Over-ear, black or grey" },
    { title: "Cookbook: weeknight dinners", links: ["https://books.example.com/weeknight"] },
    { title: "Hiking socks", mode: "choice", notes: "Size L, any wool brand" },
    { title: "Board game for 4+ players", mode: "choice", links: ["https://games.example.com/a", "https://games.example.com/b"] },
  ],
  "Jo Test": [
    { title: "Yoga mat", starred: true, links: ["https://www.example.com/yoga-mat"], notes: "Purple if possible" },
    { title: "Candle set", notes: "Unscented or vanilla" },
    { title: "Plant pot (large)", mode: "choice" },
    { title: "Gift card: coffee shop" },
    { title: "Scarf", mode: "choice", notes: "Something warm, any colour" },
  ],
  "Sam Test": [
    { title: "Bike lights", starred: true, links: ["https://bikes.example.com/lights"] },
    { title: "Water bottle", links: ["https://www.example.com/bottle"], notes: "Insulated, 750 ml" },
    { title: "Puzzle (1000 pieces)", mode: "choice" },
    { title: "Phone stand" },
  ],
};
// One item already claimed by another test person, so the "someone's getting this" state shows.
const CLAIM = { by: "Sam Test", owner: "Jo Test", title: "Candle set" };

async function call(path, { method = "POST", body, cookie } = {}) {
  const res = await fetch(BASE + path, {
    method, body: body ? JSON.stringify(body) : undefined,
    headers: { "x-giftlist-client": "1", "content-type": "application/json", ...(cookie ? { cookie } : {}) },
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status} ${json.message ?? ""}`);
  return { json, cookie: res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ") };
}

const people = {};
for (const name of Object.keys(LISTS)) {
  const j = await call("/api/join", { body: { code, displayName: name, pin: TEST_PIN } });
  people[name] = { cookie: j.cookie, groupId: j.json.group?.id ?? j.json.member?.groupId };
  console.log(`joined ${name}`);
}
const gid = Object.values(people)[0].groupId;
if (!gid) throw new Error("No group id in the join response");
const ids = {};
for (const [name, items] of Object.entries(LISTS)) {
  for (const it of items) {
    const r = await call(`/api/groups/${gid}/items`, { cookie: people[name].cookie, body: { mode: "exact", links: [], ...it } });
    ids[`${name}/${it.title}`] = r.json.item.id;
  }
  console.log(`${name}: ${items.length} items`);
}
await call(`/api/items/${ids[`${CLAIM.owner}/${CLAIM.title}`]}/claim`, { cookie: people[CLAIM.by].cookie, body: {} });
console.log(`${CLAIM.by} is getting ${CLAIM.owner}'s "${CLAIM.title}"`);
