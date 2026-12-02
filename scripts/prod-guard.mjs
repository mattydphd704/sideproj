// Refuses a prod deploy unless the TPM's go-ahead for a named push is given (RELEASES.md, REL-06).
// Usage: PROD_GO_AHEAD=prod-push1 npm run deploy:prod
import { readFileSync } from "node:fs";
const push = process.env.PROD_GO_AHEAD;
const releases = readFileSync("docs/RELEASES.md", "utf8");
const fail = (m) => { console.error(`Prod deploy refused: ${m}`); process.exit(1); };
if (!push || !/^prod-push\d+$/.test(push)) fail("set PROD_GO_AHEAD to the approved push, e.g. prod-push1.");
// The push's own section: from "## N. prod-pushN" to the next "## " heading.
const section = releases.split(/^## /m).find((s) => new RegExp(`^\\d+\\. ${push}\\b`).test(s)) ?? "";
if (!section) fail(`no "${push}" section in docs/RELEASES.md.`);
if (!/^\| REL-06[^|]*\| ✅/m.test(section)) fail(`REL-06 (the TPM's go-ahead) isn't ✅ for ${push} in docs/RELEASES.md.`);
const cfg = readFileSync("wrangler.prod.jsonc", "utf8");
if (cfg.includes("PENDING-CREATE")) fail("the prod database isn't created yet (database_id is PENDING-CREATE).");
if (/REVIEW_TOOL/.test(cfg.replace(/\/\/.*$/gm, ""))) fail("REVIEW_TOOL must not be set on prod.");
console.log(`Prod go-ahead found for ${push}.`);
