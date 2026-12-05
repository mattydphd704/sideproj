// My list, Everyone and My claims for real (UI_INTERACTION_MAPS §3–§6; TEST_PLAN UI-25 to UI-28, ITM-14).
// Other people act from their own "browser": a separate request context with its own cookies.
import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
type Playwright = Parameters<Parameters<typeof test>[2]>[0]["playwright"];
import { seed } from "./seed";
import { expectNoSideScroll, joinAs } from "./helpers";

test.beforeEach(async () => { await seed.clearRateLimits(); });

type Other = { req: APIRequestContext; id: string; name: string };
const BASE = "http://127.0.0.1:5288";
const H = { "x-giftlist-client": "1" };

async function other(playwright: Playwright, code: string, name: string): Promise<Other> {
  const join = await playwright.request.newContext({ baseURL: BASE, extraHTTPHeaders: H });
  const r = await join.post("/api/join", { data: { code, displayName: name, pin: "1234" } });
  expect(r.status()).toBe(201);
  // The member cookie is Secure, so a plain-http request context won't send it back by itself: pass it on.
  const cookie = r.headersArray().filter((h) => h.name.toLowerCase() === "set-cookie").map((h) => h.value.split(";")[0]).join("; ");
  const req = await playwright.request.newContext({ baseURL: BASE, extraHTTPHeaders: { ...H, cookie } });
  return { req, id: (await r.json()).member.id, name };
}
const addAs = async (o: Other, gid: string, data: Record<string, unknown>) => {
  const r = await o.req.post(`/api/groups/${gid}/items`, { data });
  expect(r.status(), await r.text()).toBe(201);
  return (await r.json()).item.id as string;
};
const groupId = (page: Page) => new URL(page.url()).pathname.split("/")[2]!;

async function addItem(page: Page, f: { title: string; link?: string; like?: boolean; links?: string[]; describe?: string; only?: string[]; star?: boolean }) {
  await page.getByRole("button", { name: "Add item" }).first().click();
  const sheet = page.getByRole("dialog", { name: "Add item" });
  if (f.like) await sheet.getByLabel("Something like this").check();
  await sheet.getByLabel("What is it?").fill(f.title);
  const links = f.links ?? (f.link ? [f.link] : []);
  for (let i = 0; i < links.length; i++) {
    if (i > 0) await sheet.getByRole("button", { name: "Add another link" }).click();
    await sheet.locator(`#item-link-${i}`).fill(links[i]!);
  }
  if (f.describe) await sheet.getByLabel("Describe it (optional)").fill(f.describe);
  if (f.only) { await sheet.getByLabel("Only these people").check(); for (const n of f.only) await sheet.getByLabel(n, { exact: true }).check(); }
  if (f.star) await sheet.getByLabel("Mark as Really want").check();
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(sheet).toBeHidden();
}

test("[UI-25] My list: empty, add with checks, link on the item, who can see it, star order, edit (SC-20 to SC-24, SC-27) @desktop", async ({ page, playwright }) => {
  const g = await seed.group("List Family");
  await other(playwright, g.display, "Alex"); await other(playwright, g.display, "Jo");
  await joinAs(page, g.display, "Sam");
  await expect(page.getByRole("heading", { name: "Nothing on your list yet" })).toBeVisible();
  await expect(page.getByText(/^Preview:/)).toHaveCount(0); // no preview banner once real (G49)
  await expectNoSideScroll(page);

  // SC-27: every mistake, each under its field, nothing saved.
  await page.getByRole("button", { name: "Add item" }).first().click();
  const sheet = page.getByRole("dialog", { name: "Add item" });
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(sheet.getByText("Enter what it is.")).toBeVisible();
  await expect(sheet.getByLabel("What is it?")).toBeFocused();
  await sheet.getByLabel("What is it?").fill("Camera");
  await sheet.locator("#item-link-0").fill("not a link");
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(sheet.getByText("That link doesn't look right. Paste the full address, starting with https://")).toBeVisible();
  await sheet.locator("#item-link-0").fill("");
  await sheet.getByLabel("Only these people").check();
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(sheet.getByText("Choose at least one person.")).toBeVisible();
  await sheet.getByLabel("Close").click();
  await page.getByRole("alertdialog", { name: "Discard what you typed?" }).getByRole("button", { name: "Discard" }).click(); // BUG-013
  await expect(page.getByRole("heading", { name: "Nothing on your list yet" })).toBeVisible();

  // SC-20: exact item with a link; the site name shows on the item, clickable.
  await addItem(page, { title: "Kettle", link: "https://www.shop.example.com/kettle" });
  await expect(page.getByText("Item added")).toBeVisible();
  await expect(page.getByRole("link", { name: /shop\.example\.com/ })).toHaveAttribute("href", "https://www.shop.example.com/kettle");
  // SC-21: something like this with 3 links.
  await addItem(page, { title: "Mug", like: true, links: ["https://a.example.com/1", "https://b.example.com/2", "https://c.example.com/3"], describe: "Big and blue" });
  const mug = page.locator("li", { has: page.getByRole("heading", { name: "Mug" }) });
  await expect(mug.getByText("Something like this", { exact: false })).toBeVisible();
  await expect(mug.getByRole("link")).toHaveCount(3);
  await expect(mug.getByText("Big and blue")).toBeVisible();
  // SC-22: only Alex can see it.
  await addItem(page, { title: "Surprise", only: ["Alex"] });
  await expect(page.getByText("Only Alex can see this", { exact: false })).toBeVisible();
  // SC-23: starring moves an item to the top (G52: starred first, then newest).
  const titles = () => page.locator("main li h3").allInnerTexts();
  expect((await titles()).map((x) => x.trim())).toEqual(["Surprise", "Mug", "Kettle"]);
  await page.locator("li", { has: page.getByRole("heading", { name: "Kettle" }) }).getByRole("button", { name: "Really want" }).click();
  await expect.poll(async () => (await titles())[0]!.replace(/^★?\s*/, "").trim()).toBe("Kettle");
  // SC-24: edit the title and who can see it.
  await page.locator("li", { has: page.getByRole("heading", { name: "Surprise" }) }).getByRole("button", { name: "Edit" }).click();
  const edit = page.getByRole("dialog", { name: "Edit item" });
  await edit.getByLabel("What is it?").fill("Big surprise");
  await edit.getByLabel("Jo", { exact: true }).check();
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Changes saved")).toBeVisible();
  await expect(page.getByText("Only Alex and Jo can see this", { exact: false })).toBeVisible();
  // Saved on the server: still there after a reload.
  await page.reload();
  await expect(page.getByRole("heading", { name: "Big surprise" })).toBeVisible();
  await expectNoSideScroll(page);
});

test("[UI-37] BUG-013: a tap outside a form keeps it open; closing with something typed asks first", async ({ page, playwright }) => {
  const g = await seed.group("Draft Family");
  await other(playwright, g.display, "Alex");
  await joinAs(page, g.display, "Sam");
  await page.getByRole("button", { name: "Add item" }).first().click();
  const sheet = page.getByRole("dialog", { name: "Add item" });
  await sheet.getByLabel("What is it?").fill("Bike helmet");
  await sheet.getByLabel("Describe it (optional)").fill("Blue, size M");
  // Tap on the dimmed background above the sheet: nothing is lost.
  await page.mouse.click(10, 10);
  await expect(sheet).toBeVisible();
  await expect(sheet.getByLabel("What is it?")).toHaveValue("Bike helmet");
  // Escape asks; Keep editing is focused and keeps everything.
  await page.keyboard.press("Escape");
  const ask = page.getByRole("alertdialog", { name: "Discard what you typed?" });
  await expect(ask.getByText("It hasn't been saved yet.")).toBeVisible();
  await expect(ask.getByRole("button", { name: "Keep editing" })).toBeFocused();
  await ask.getByRole("button", { name: "Keep editing" }).click();
  await expect(ask).toBeHidden();
  await expect(sheet.getByLabel("Describe it (optional)")).toHaveValue("Blue, size M");
  // The X asks too; Escape on the question means keep editing.
  await sheet.getByLabel("Close").click();
  await page.keyboard.press("Escape");
  await expect(ask).toBeHidden();
  await expect(sheet.getByLabel("What is it?")).toHaveValue("Bike helmet");
  // Save still works straight away.
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByText("Bike helmet")).toBeVisible();
  // An untouched form closes without asking (nothing to lose); Edit with no change too.
  await page.getByRole("button", { name: "Add item" }).first().click();
  await sheet.getByLabel("Close").click();
  await expect(sheet).toBeHidden();
  await expect(ask).toHaveCount(0);
  // Discard really discards.
  await page.getByRole("button", { name: "Add item" }).first().click();
  await sheet.getByLabel("What is it?").fill("Socks");
  await sheet.getByLabel("Close").click();
  await ask.getByRole("button", { name: "Discard" }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByText("Socks")).toHaveCount(0);
});

test("[UI-26] Remove, restore, delete forever; what the giver sees (SC-25, SC-26, SC-35)", async ({ page, playwright }) => {
  const g = await seed.group("Lamp Family");
  const alex = await other(playwright, g.display, "Alex");
  await joinAs(page, g.display, "Sam");
  const gid = groupId(page);
  await addItem(page, { title: "Lamp" });
  const lampId = (await (await alex.req.get(`/api/groups/${gid}/everyone`)).json()).people[0].items[0].id;
  expect((await alex.req.post(`/api/items/${lampId}/claim`, { data: {} })).status()).toBe(201);

  await page.getByRole("button", { name: "Remove", exact: true }).first().click();
  await page.getByRole("alertdialog", { name: 'Remove "Lamp"?' }).getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("Item removed")).toBeVisible();
  await expect(page.getByText("Removed (you can restore these any time)")).toBeVisible();
  // Alex sees "Removed by Sam" on Everyone and the claim stays.
  const ev = await (await alex.req.get(`/api/groups/${gid}/everyone`)).json();
  expect(ev.people[0].items[0].state).toBe("removed");
  await page.getByRole("button", { name: "Restore" }).click();
  await expect(page.getByText("Item restored")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Lamp" })).toBeVisible();
  // Delete forever, after the confirmation; Alex keeps a note.
  await page.getByRole("button", { name: "Remove", exact: true }).first().click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Remove" }).click();
  await page.getByRole("button", { name: "Delete forever" }).click();
  await page.getByRole("alertdialog", { name: 'Delete "Lamp" forever?' }).getByRole("button", { name: "Delete forever" }).click();
  await expect(page.getByText("Deleted forever")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Lamp", exact: true })).toHaveCount(0);
  await expect(page.getByText("Removed (you can restore these any time)")).toHaveCount(0);
  const notes = (await (await alex.req.get(`/api/groups/${gid}/my-claims`)).json()).notes;
  expect(notes).toEqual([expect.objectContaining({ name: "Sam", title: "Lamp" })]);
});

test("[UI-27] Everyone: hidden items, I'll get this, fair share, someone faster, pop-up (SC-28 to SC-32) @desktop", async ({ page, playwright }) => {
  const g = await seed.group("Giving Family");
  const sam = await other(playwright, g.display, "Sam");
  const jo = await other(playwright, g.display, "Jo");
  await joinAs(page, g.display, "Alex");
  const gid = groupId(page);
  const ids: string[] = [];
  for (const [title, star] of [["Book", false], ["Scarf", false], ["Gloves", false], ["Hat", false], ["Bike", true]] as const) {
    ids.push(await addAs(sam, gid, { title, starred: star, links: title === "Bike" ? ["https://bikes.example.com/b"] : [] }));
  }
  await addAs(sam, gid, { title: "Only for Jo", visibility: "some", visibleTo: [jo.id] });

  await page.getByRole("button", { name: "Everyone" }).click();
  const samSec = page.locator("[data-slot=card]", { has: page.getByRole("heading", { name: "Sam" }) });
  // SC-28: starred first, then newest; link on the item. SC-29: the item shared only with Jo isn't there.
  await expect(samSec.locator("li h3")).toHaveText([/Bike/, "Hat", "Gloves", "Scarf", "Book"]);
  await expect(samSec.getByRole("link", { name: /bikes\.example\.com/ })).toBeVisible();
  await expect(page.getByText("Only for Jo")).toHaveCount(0);
  await expect(samSec.locator("li img, li [role=img]")).toHaveCount(0); // no pictures in the list (P4-2)

  // SC-30: get one; Jo then sees "Alex is getting this"; Sam sees nothing.
  await samSec.locator("li", { has: page.getByRole("heading", { name: "Book" }) }).getByRole("button", { name: "I'll get this" }).click();
  await expect(page.getByText("Added to My claims")).toBeVisible();
  await expect(samSec.locator("li", { has: page.getByRole("heading", { name: "Book" }) }).getByText("You're getting this")).toBeVisible();
  const joView = await (await jo.req.get(`/api/groups/${gid}/everyone`)).json();
  expect(joView.people.find((p: any) => p.displayName === "Sam").items.find((i: any) => i.title === "Book")).toMatchObject({ state: "taken", by: "Alex" });
  expect(JSON.stringify(await (await sam.req.get(`/api/groups/${gid}/my-items`)).json())).not.toContain("Alex");

  // SC-31: Jo is faster on Scarf while Alex's screen still shows it available.
  expect((await jo.req.post(`/api/items/${ids[1]}/claim`, { data: {} })).status()).toBe(201);
  await samSec.locator("li", { has: page.getByRole("heading", { name: "Scarf" }) }).getByRole("button", { name: "I'll get this" }).click();
  await expect(page.getByText("Someone just said they'll get this. The list has been updated.")).toBeVisible();
  await expect(samSec.locator("li", { has: page.getByRole("heading", { name: "Scarf" }) }).getByText("Jo is getting this")).toBeVisible();

  // SC-32: Gloves → Alex would have 2 of 5 (fine); Hat → 3 of 5: "Leave some for others?". Cancel keeps it available.
  await samSec.locator("li", { has: page.getByRole("heading", { name: "Gloves" }) }).getByRole("button", { name: "I'll get this" }).click();
  await expect(samSec.locator("li", { has: page.getByRole("heading", { name: "Gloves" }) }).getByText("You're getting this")).toBeVisible();
  const hat = samSec.locator("li", { has: page.getByRole("heading", { name: "Hat" }) });
  await hat.getByRole("button", { name: "I'll get this" }).click();
  const warn = page.getByRole("alertdialog", { name: "Leave some for others?" });
  await expect(warn.getByText("You'd be getting 3 of Sam's 5 items. Consider leaving some for others.")).toBeVisible();
  await warn.getByRole("button", { name: "Cancel" }).click();
  await expect(hat.getByRole("button", { name: "I'll get this" })).toBeVisible();
  await hat.getByRole("button", { name: "I'll get this" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Get it anyway" }).click();
  await expect(hat.getByText("You're getting this")).toBeVisible();

  // Pop-up: whose list, the type, each link, a gift icon instead of a picture.
  await samSec.getByRole("button", { name: /Bike/ }).click();
  const pop = page.getByRole("dialog", { name: "Bike" });
  await expect(pop.getByText("On Sam's list")).toBeVisible();
  await expect(pop.getByRole("link", { name: "Open link · bikes.example.com" })).toBeVisible();
  await expect(pop.locator("svg.lucide-gift")).toBeVisible();
  await page.keyboard.press("Escape");
  // C4 (UI-41): item names in the app's teal (the --primary colour), in Everyone.
  const nameColor = await samSec.locator("li h3 span").first().evaluate((el) => getComputedStyle(el).color);
  const primary = await page.evaluate(() => { const d = document.createElement("span"); d.style.color = "var(--primary)"; document.body.appendChild(d); const c = getComputedStyle(d).color; d.parentNode?.removeChild(d); return c; });
  expect(nameColor).toBe(primary);
  // BUG-014 (UI-38): a tap on the empty part of a block opens it too; its buttons don't.
  const hatBlock = samSec.locator("li", { has: page.getByRole("heading", { name: "Hat" }) });
  const box = (await hatBlock.boundingBox())!;
  await page.mouse.click(box.x + box.width - 12, box.y + 12);
  await expect(page.getByRole("dialog", { name: "Hat" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Hat" })).toBeHidden();

  // My claims: the one-line reminder (3 of 5).
  await page.getByRole("button", { name: "My claims" }).click();
  await expect(page.getByText("You have 3 of 5 items.")).toBeVisible();
  await expectNoSideScroll(page);
});

test("[UI-28] My claims: bought grouping, Are you sure, Updated, off-list gift only for the giver (SC-33, SC-34, SC-36)", async ({ page, playwright }) => {
  const g = await seed.group("Claims Family");
  const sam = await other(playwright, g.display, "Sam");
  const jo = await other(playwright, g.display, "Jo");
  await joinAs(page, g.display, "Alex");
  const gid = groupId(page);
  const kettle = await addAs(sam, gid, { title: "Kettle" });
  await addAs(sam, gid, { title: "Toaster" });
  await page.getByRole("button", { name: "Everyone" }).click();
  for (const n of ["Kettle", "Toaster"]) {
    const row = page.locator("li", { has: page.getByRole("heading", { name: n }) });
    await row.getByRole("button", { name: "I'll get this" }).click();
    await expect(row.getByText("You're getting this")).toBeVisible();
  }
  await page.getByRole("button", { name: "My claims" }).click();
  const forSam = page.locator("[data-slot=card]", { has: page.getByRole("heading", { name: "For Sam" }) });
  await expect(forSam.getByText("2 items · 0 bought")).toBeVisible();
  // SC-33: Bought moves it into the Bought group; stopping it asks first.
  await forSam.locator("li", { has: page.getByRole("heading", { name: "Kettle" }) }).getByRole("switch", { name: "Bought" }).check();
  await expect(forSam.getByRole("heading", { name: "Bought (1)" })).toBeVisible();
  await expect(forSam.getByText("2 items · 1 bought")).toBeVisible();
  await forSam.locator("li", { has: page.getByRole("heading", { name: "Kettle" }) }).getByRole("button", { name: "I'm not getting this" }).click();
  const sure = page.getByRole("alertdialog", { name: "Are you sure?" });
  await sure.getByRole("button", { name: "No, keep as claimed for Sam" }).click();
  await expect(forSam.getByRole("heading", { name: "Kettle" })).toBeVisible();
  // Saved: still bought after a reload.
  await page.reload();
  await expect(page.locator("li", { has: page.getByRole("heading", { name: "Kettle" }) }).getByRole("switch", { name: "Bought" })).toBeChecked();

  // SC-34: Sam edits Kettle → Alex sees Updated and taps Got it.
  expect((await sam.req.patch(`/api/items/${kettle}`, { data: { title: "Kettle, red", links: [] } })).status()).toBe(200);
  await page.reload();
  const k = page.locator("li", { has: page.getByRole("heading", { name: "Kettle, red" }) });
  await expect(k.getByText("Updated")).toBeVisible();
  await k.getByRole("button", { name: "Got it" }).click();
  await expect(k.getByText("Updated")).toHaveCount(0);

  // SC-36: something not on Jo's list: only Alex sees it.
  const forJo = page.locator("[data-slot=card]", { has: page.getByRole("heading", { name: "For Jo" }) });
  // C1 (UI-39): the link says it's secret before it's tapped.
  await forJo.getByRole("button", { name: "Add secret item for Jo (only visible to you)" }).click();
  const off = page.getByRole("dialog", { name: "Secret item for Jo" });
  await expect(off.getByText("Jo will not see this item on their list. Only you can see it.")).toBeVisible();
  await off.getByLabel("What is it?").fill("Concert tickets");
  await off.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Added. Only you can see it.")).toBeVisible();
  await expect(forJo.getByText("Secret item", { exact: true })).toBeVisible();
  await expect(forJo.getByText("Only you can see this item")).toBeVisible(); // C2 re-opened (UI-40)
  await page.getByRole("button", { name: "Everyone" }).click();
  await expect(page.locator("[data-slot=card]", { has: page.getByRole("heading", { name: "Jo" }) }).getByText("Only you can see this item")).toBeVisible();
  await page.getByRole("button", { name: "My claims" }).click();
  for (const o of [jo, sam]) {
    const all = JSON.stringify([await (await o.req.get(`/api/groups/${gid}/my-items`)).json(), await (await o.req.get(`/api/groups/${gid}/everyone`)).json(), await (await o.req.get(`/api/groups/${gid}/my-claims`)).json()]);
    expect(all, o.name).not.toContain("Concert tickets");
  }
  // C2 (UI-40): the giver edits it from its details pop-up; C3: a small icon, no big picture box.
  await forJo.getByRole("button", { name: "Concert tickets" }).click();
  const det = page.getByRole("dialog", { name: "Concert tickets" });
  await expect(det.locator("svg.lucide-gift")).toBeVisible();
  expect((await det.locator("svg.lucide-gift").locator("..").boundingBox())!.height).toBeLessThanOrEqual(48);
  await det.getByRole("button", { name: "Edit" }).click();
  const ed = page.getByRole("dialog", { name: "Edit secret item for Jo" });
  await expect(ed.getByLabel("What is it?")).toHaveValue("Concert tickets");
  await ed.getByLabel("What is it?").fill("Concert tickets (2)");
  await ed.locator("#off-link").fill("https://tickets.example.com/show");
  await ed.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved. Only you can see it.")).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Concert tickets (2)" }).getByRole("link", { name: /tickets\.example\.com/ })).toBeVisible();
  await page.keyboard.press("Escape");
  for (const o of [jo, sam]) {
    const all = JSON.stringify([await (await o.req.get(`/api/groups/${gid}/everyone`)).json(), await (await o.req.get(`/api/groups/${gid}/my-claims`)).json()]);
    expect(all, o.name).not.toContain("Concert tickets");
  }
  // Items on someone's real list have no Edit in their pop-up.
  // Stopping an off-list gift deletes it, after "Are you sure?".
  await forJo.getByRole("button", { name: "I'm not getting this" }).click();
  await expect(page.getByText("This isn't on Jo's list, so it will be deleted.")).toBeVisible();
  await page.getByRole("alertdialog").getByRole("button", { name: "Yes, remove from my claimed list for Jo" }).click();
  await expect(page.getByText(/Concert tickets/)).toHaveCount(0);
});

test("[ITM-14] Freshness: another member's change shows within 5 seconds, and at once on a tab switch (SC-37)", async ({ page, playwright }) => {
  const g = await seed.group("Fresh Family");
  const sam = await other(playwright, g.display, "Sam");
  await joinAs(page, g.display, "Alex");
  const gid = groupId(page);
  await page.getByRole("button", { name: "Everyone" }).click();
  await expect(page.getByText("Nothing on Sam's list yet.")).toBeVisible();
  await addAs(sam, gid, { title: "Telescope" });
  await expect(page.getByRole("heading", { name: "Telescope" })).toBeVisible({ timeout: 7000 }); // within 5 s (+ margin)
  await page.getByRole("button", { name: "My list" }).click();
  await addAs(sam, gid, { title: "Star chart" });
  await page.getByRole("button", { name: "Everyone" }).click();
  await expect(page.getByRole("heading", { name: "Star chart" })).toBeVisible({ timeout: 1500 }); // at once on a tab switch
});
