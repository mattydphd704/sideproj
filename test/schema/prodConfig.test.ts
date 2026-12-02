// REL-12: the prod deploy config stays safe (prod-push1, RELEASES.md).
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const strip = (s: string) => s.replace(/^\s*\/\/.*$/gm, "");
const prod = JSON.parse(strip(readFileSync("wrangler.prod.jsonc", "utf8")));
const dev = JSON.parse(strip(readFileSync("wrangler.dev.jsonc", "utf8")));

describe("REL-12 prod config", () => {
  it("is prod, with its own Worker and database", () => {
    expect(prod.vars.APP_ENV).toBe("prod");
    expect(prod.name).toBe("giftlist-prod");
    expect(prod.d1_databases[0].database_name).toBe("giftlist-prod");
    expect(prod.d1_databases[0].database_id).not.toBe(dev.d1_databases[0].database_id);
  });
  it("never switches on the dev Comment tool", () => {
    expect(prod.vars.REVIEW_TOOL).toBeUndefined();
  });
  it("keeps the same app settings as dev apart from the environment and review tool", () => {
    const { APP_ENV: _a, REVIEW_TOOL: _r, ...devRest } = dev.vars;
    const { APP_ENV: _b, ...prodRest } = prod.vars;
    expect(prodRest).toEqual(devRest);
    expect(prod.triggers).toEqual(dev.triggers);
    expect(prod.main).toBe(dev.main);
  });
  it("refuses a deploy without the go-ahead", () => {
    let out = "";
    try { execFileSync("node", ["scripts/prod-guard.mjs"], { env: { ...process.env, PROD_GO_AHEAD: "" }, stdio: "pipe" }); }
    catch (e) { out = String((e as { stderr: Buffer }).stderr); }
    expect(out).toMatch(/Prod deploy refused/);
  });
});
