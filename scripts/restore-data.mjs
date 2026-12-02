// REL-05: turn a `wrangler d1 export` file into a data-only restore script for a database that was
// first created from our migrations (the export inserts each table's rows right after creating it, so
// it can't be replayed as-is into an empty database). Usage: node scripts/restore-data.mjs <export.sql> <out.sql>
import { readFileSync, writeFileSync } from "node:fs";
const [src, out] = process.argv.slice(2);
if (!src || !out) { console.error("Usage: node scripts/restore-data.mjs <export.sql> <out.sql>"); process.exit(1); }
const lines = readFileSync(src, "utf8").split("\n");
const inserts = [];
let cur = null;
for (const line of lines) {
  if (cur !== null) { cur += "\n" + line; if (/\);\s*$/.test(line)) { inserts.push(cur); cur = null; } continue; }
  if (/^INSERT INTO "(d1_migrations|sqlite_sequence)"/.test(line)) continue; // the target's own migration record stays
  if (line.startsWith("INSERT INTO ")) { if (/\);\s*$/.test(line)) inserts.push(line); else cur = line; }
}
writeFileSync(out, ["PRAGMA defer_foreign_keys=TRUE;", ...inserts].join("\n") + "\n");
console.log(`${inserts.length} rows written to ${out}`);
