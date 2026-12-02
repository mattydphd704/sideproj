// Sections 2–4 preview screens (UI_INTERACTION_MAPS §2.0): every mapped step can be walked.
// The people are real members of a real local group; items and claims are browser-only preview data.
import { expect, test, type APIRequestContext } from "@playwright/test";
import { seed } from "./seed";
import { expectNoSideScroll, joinAs } from "./helpers";

test.beforeEach(async () => { await seed.clearRateLimits(); });

/** Others join from their own "browser" (a separate request context with its own cookies). */
async function othersJoin(request: APIRequestContext, code: string, names: string[]) {
  for (const displayName of names) {
    const r = await request.post("/api/join", { headers: { "x-giftlist-client": "1" }, data: { code, displayName, pin: "1234" } });
    expect(r.status()).toBe(201);
  }
}

test("[GRP-01] My list: empty state, add with checks, who can see it, star, remove, restore", async ({ page, request }) => {
  const g = await seed.group("Preview Family");
  await othersJoin(request, g.display, ["Ann", "Ben", "Cal"]);
  await joinAs(page, g.display, "Pat");
  await expect(page.getByText("Signed in as Pat")).toBeVisible();
  await expect(page.getByText(/^Preview: sample screens/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Nothing on your list yet" })).toBeVisible();
  await expectNoSideScroll(page);

  await page.getByRole("button", { name: "Add item" }).first().click();
  const sheet = page.getByRole("dialog", { name: "Add item" });
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(sheet.getByText("Enter what it is.")).toBeVisible();
  await sheet.getByLabel("What is it?").fill("Camera");
  await sheet.getByLabel("Link to the product").fill("https://example.com/camera");
  await sheet.getByLabel("Only these people").check();
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(sheet.getByText("Choose at least one person.")).toBeVisible();
  await sheet.getByLabel("Ann").check();
  await sheet.getByLabel("Mark as Really want").check();
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Item added")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Camera" })).toBeVisible();
  await expect(page.getByText("Only Ann can see this")).toBeVisible();
  await expect(page.getByRole("button", { name: "Really want" }).first()).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "Remove" }).first().click();
  await page.getByRole("alertdialog", { name: 'Remove "Camera"?' }).getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("Removed (you can restore these any time)")).toBeVisible(); // no time limit (G55)
  await page.getByRole("button", { name: "Restore" }).click();
  await expect(page.getByRole("heading", { name: "Camera" })).toBeVisible();
  // Last season (T-29) is hidden until archive is built (TPM comment P4-4, B-021); the logic is kept.
  await expect(page.getByText("Last season")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Re-add to my list" })).toHaveCount(0);
});

test("[GRP-02] Everyone, item details, fair share, someone faster; My claims; Invite and People", async ({ page, request }) => {
  const g = await seed.group("Giving Family");
  await othersJoin(request, g.display, ["Ann", "Ben", "Cal"]);
  await joinAs(page, g.display, "Pat");
  await page.getByRole("button", { name: "Everyone" }).click();
  await expect(page).toHaveURL(/\/everyone$/);
  await expect(page.getByRole("heading", { name: "Ann" })).toBeVisible();
  await expect(page.getByText("Ben is getting this")).toBeVisible(); // Ann's cookbook
  await expectNoSideScroll(page);

  // Item details sheet (T-31).
  await page.getByRole("button", { name: "Sample: Wool scarf" }).click();
  const details = page.getByRole("dialog", { name: "Sample: Wool scarf" });
  await expect(details.getByText(/On Ann's list/)).toBeVisible();
  await expect(details.getByRole("link", { name: "Open link · etsy.com" })).toHaveAttribute("href", "https://www.etsy.com/search?q=wool%20scarf");
  await expect(details.getByRole("img", { name: "Photo of Sample: Wool scarf" })).toBeVisible(); // sample photo
  await details.getByRole("button", { name: "Close" }).click();

  // Fair share (G45): Ann has 5 items and Pat already has 2. A 3rd (60%) warns; Cancel keeps it available (T-32, T-33).
  const scarfRow = page.locator("li", { hasText: "Sample: Wool scarf" });
  await scarfRow.getByRole("button", { name: "I'll get this" }).click();
  const warn = page.getByRole("alertdialog", { name: "Leave some for others?" });
  await expect(warn).toContainText("You'd be getting 3 of Ann's 5 items. Consider leaving some for others.");
  await warn.getByRole("button", { name: "Cancel" }).click();
  await expect(scarfRow.getByRole("button", { name: "I'll get this" })).toBeVisible();
  const ann = page.locator("li", { hasText: "Sample: Wireless headphones" });
  await ann.getByRole("button", { name: "I'll get this" }).click();
  await page.getByRole("alertdialog", { name: "Leave some for others?" }).getByRole("button", { name: "Get it anyway" }).click();
  await expect(ann.getByText("You're getting this")).toBeVisible();
  // Below the threshold there's no warning: Ben has only 2 items.
  await page.locator("li", { hasText: "Sample: Coffee grinder" }).getByRole("button", { name: "I'll get this" }).click();
  await expect(page.getByRole("alertdialog")).toHaveCount(0);

  // Someone was faster (T-34).
  await page.locator("li", { hasText: "Sample: Plant pot" }).getByRole("button", { name: "I'll get this" }).click();
  await expect(page.getByText("Someone just said they'll get this.")).toBeVisible();

  // My claims (T-35 to T-40).
  await page.getByRole("button", { name: "My claims" }).click();
  await expect(page.getByRole("heading", { name: "For Ann" })).toBeVisible();
  // The reminder shows only where the threshold is met (Ann: 3 of 5), as one line, last in the section.
  const annCard = page.locator("[data-slot=card]", { has: page.getByRole("heading", { name: "For Ann" }) });
  await expect(annCard.getByRole("status")).toHaveText("Leave some for others · You have 3 of 5 items.");
  expect((await annCard.getByRole("status").boundingBox())!.height).toBeLessThan(40); // one line on a phone
  const benCard = page.locator("[data-slot=card]", { has: page.getByRole("heading", { name: "For Ben" }) });
  await expect(benCard.getByRole("status")).toHaveCount(0);
  await expect(annCard.getByText("3 items · 0 bought")).toBeVisible();
  // Item details open from My claims too (TPM comment P2).
  await annCard.getByRole("button", { name: "Sample: Candle set" }).click();
  await expect(page.getByRole("dialog", { name: "Sample: Candle set" })).toContainText("On Ann's list");
  await page.getByRole("dialog", { name: "Sample: Candle set" }).getByRole("button", { name: "Close" }).click();
  // Collapse hides only the items; the name and count stay.
  await annCard.getByRole("button", { name: "Hide items: For Ann" }).click();
  await expect(annCard.getByText("Sample: Candle set")).toBeHidden();
  await expect(annCard.getByText("3 items · 0 bought")).toBeVisible();
  await annCard.getByRole("button", { name: "Show items: For Ann" }).click();
  await expect(annCard.getByText("Sample: Candle set")).toBeVisible();
  const shoes = page.locator("li", { hasText: "Sample: Running shoes" });
  await expect(shoes.getByText("Updated")).toBeVisible();
  await shoes.getByRole("button", { name: "Got it" }).click();
  await expect(shoes.getByText("Updated")).toHaveCount(0);
  const phones = annCard.locator("li", { hasText: "Sample: Wireless headphones" });
  await phones.getByRole("switch", { name: "Bought" }).check();
  await expect(phones.getByRole("switch", { name: "Bought" })).toBeChecked();
  await phones.getByRole("button", { name: "I'm not getting this" }).click();
  // It's marked Bought, so it asks first, with explicit Yes/No (TPM comment P2).
  const stop = page.getByRole("alertdialog", { name: "Are you sure?" });
  await expect(stop).toContainText("goes back on Ann's list");
  await stop.getByRole("button", { name: "No, keep as claimed for Ann" }).click();
  await expect(phones).toBeVisible();
  await phones.getByRole("button", { name: "I'm not getting this" }).click();
  await page.getByRole("alertdialog", { name: "Are you sure?" }).getByRole("button", { name: "Yes, remove from my claimed list for Ann" }).click();
  await expect(page.getByText("You're not getting this any more")).toBeVisible();
  await expect(annCard.getByText("Sample: Wireless headphones")).toHaveCount(0);
  await expect(page.getByText("No longer on Ben's list")).toBeVisible();
  await expectNoSideScroll(page);

  // Invite and People (T-11, T-12).
  await page.getByRole("button", { name: "Invite" }).click();
  await expect(page.getByRole("dialog", { name: "Invite people" })).toContainText(`/j/${g.display}`);
  await page.getByRole("dialog", { name: "Invite people" }).getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: /^People \(4\)/ }).click();
  const people = page.getByRole("dialog", { name: "Who's in Giving Family" });
  await expect(people).toContainText("Pat (you)");
  await expect(people).toContainText("Cal");
});

test("[GRP-03] the preview is per browser and can be reset; nobody else's browser sees it", async ({ page, browser }) => {
  const g = await seed.group("Reset Family");
  await joinAs(page, g.display, "Pat");
  await page.getByRole("button", { name: "Add item" }).first().click();
  await page.getByLabel("What is it?").fill("Kettle");
  await page.getByLabel("Or describe it").fill("Any electric kettle");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: "Kettle" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Kettle" })).toBeVisible(); // kept in this browser
  const other = await (await browser.newContext()).newPage();
  await joinAs(other, g.display, "Quinn");
  await other.getByRole("button", { name: "Everyone" }).click();
  await expect(other.getByText("Kettle")).toHaveCount(0); // not on the server
  await page.getByRole("button", { name: "Reset preview" }).click();
  await expect(page.getByRole("heading", { name: "Nothing on your list yet" })).toBeVisible();
});

test("[GRP-04] TPM comments round P1: pictures, centred details, off-list gifts, purchase details, counts, nudge below, names", async ({ page, request }) => {
  const g = await seed.group("Comments Family");
  await othersJoin(request, g.display, ["Ann", "Ben", "Christina & Kids"]);
  await joinAs(page, g.display, "Pat");
  // 1. A picture spot on My list items.
  await page.getByRole("button", { name: "Add item" }).first().click();
  await page.getByLabel("What is it?").fill("Griddle");
  await page.getByLabel("Link to the product").fill("https://www.example.com/griddle");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("img", { name: "Picture from the link" })).toBeVisible();

  // 2. Item details pop up in the middle, with more details.
  await page.getByRole("button", { name: "Everyone" }).click();
  await page.getByRole("button", { name: "Sample: Wireless headphones" }).click();
  const details = page.getByRole("dialog", { name: "Sample: Wireless headphones" });
  await expect(details.getByText("Get me this specific product.")).toBeVisible();
  await expect(details.getByRole("link", { name: "Open link · bestbuy.com" })).toBeVisible();
  const box = await details.boundingBox(); const vp = page.viewportSize()!;
  expect(Math.abs(box!.y + box!.height / 2 - vp.height / 2)).toBeLessThan(vp.height * 0.15); // centred, not a bottom sheet
  await details.getByRole("button", { name: "Close" }).click();

  // 5. Possessive names read correctly.
  await expect(page.getByText("Nothing on Christina & Kids' list yet.")).toHaveCount(0); // C&K has sample items
  // 3. Something not on their list: added from My claims (TPM, P2); only the giver sees it.
  await expect(page.getByRole("button", { name: /^Add something not on/ })).toHaveCount(0); // not on Everyone any more
  await page.getByRole("button", { name: "My claims" }).click();
  const ckSection = page.locator("[data-slot=card]", { has: page.getByRole("heading", { name: "For Christina & Kids" }) });
  await ckSection.getByRole("button", { name: "Add something not on Christina & Kids' list" }).click();
  const off = page.getByRole("dialog", { name: "Something not on Christina & Kids' list" });
  await expect(off).toContainText("Christina & Kids will not see this item on their list. Only you can see it.");
  await off.getByLabel("What is it?").fill("Lego set");
  await off.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Added. Only you can see it.")).toBeVisible();
  await page.getByRole("button", { name: "Everyone" }).click();
  const ck = page.locator("[data-slot=card]", { has: page.getByRole("heading", { name: "Christina & Kids", exact: true }) });
  await expect(ck.getByText("Lego set")).toBeVisible();
  await expect(ck.getByText("Not on their list", { exact: true })).toBeVisible();

  // My claims: count by the name, Bought → Add details, nudge below the items.
  await page.getByRole("button", { name: "My claims" }).click();
  const ckClaims = page.locator("[data-slot=card]", { has: page.getByRole("heading", { name: "For Christina & Kids" }) });
  await expect(ckClaims.getByText(/^\d+ items? · 0 bought$/)).toBeVisible();
  const lego = ckClaims.locator("li", { hasText: "Lego set" });
  await lego.getByRole("switch", { name: "Bought" }).check();
  await expect(ckClaims.getByText(/ · 1 bought$/)).toBeVisible();
  await lego.getByRole("button", { name: "Add details" }).click();
  const buy = page.getByRole("dialog", { name: "Purchase details" });
  await expect(buy).toContainText("Only you can see these details.");
  await buy.getByLabel("Where you bought it").fill("Toy Shop");
  await buy.getByLabel("Order or confirmation number").fill("A-1001");
  await buy.getByLabel("Amount spent (USD)").fill("abc");
  await buy.getByRole("button", { name: "Save" }).click();
  await expect(buy.getByText("Enter an amount like 24.99.")).toBeVisible();
  await buy.getByLabel("Amount spent (USD)").fill("24.99");
  await buy.getByRole("button", { name: "Save" }).click();
  await expect(lego.getByText(/Bought at Toy Shop · \$24\.99 · Order A-1001/)).toBeVisible();
  await expect(lego.getByRole("button", { name: "Edit details" })).toBeVisible();
  // Stopping an off-list gift deletes it, after asking.
  await lego.getByRole("button", { name: "I'm not getting this" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("This isn't on Christina & Kids' list, so it will be deleted.");
  await page.getByRole("alertdialog").getByRole("button", { name: "Yes, remove from my claimed list for Christina & Kids" }).click();
  await expect(page.getByText("Lego set")).toHaveCount(0);
  // Every person has a section, even with nothing claimed yet, so an off-list gift can be added for anyone.
  const benSection = page.locator("[data-slot=card]", { has: page.getByRole("heading", { name: "For Ben" }) });
  await expect(benSection.getByRole("button", { name: "Add something not on Ben's list" })).toBeVisible();
  // The reminder (Ann: 2 of 5 is under the threshold) isn't shown; order in a section is items, then the add option.
  const annSection = page.locator("[data-slot=card]", { has: page.getByRole("heading", { name: "For Ann" }) });
  await expect(annSection.getByRole("status")).toHaveCount(0);
  await expectNoSideScroll(page);
});

test("[GRP-05] TPM comments round P2b: add a photo to an item; purchase details start empty with example text", async ({ page, request }) => {
  const g = await seed.group("Photo Family");
  await othersJoin(request, g.display, ["Ann", "Ben"]);
  await joinAs(page, g.display, "Pat");
  await page.getByRole("button", { name: "Add item" }).first().click();
  const sheet = page.getByRole("dialog", { name: "Add item" });
  await sheet.getByLabel("What is it?").fill("Mug");
  await sheet.getByLabel("Or describe it").fill("A big blue mug");
  // A tiny real PNG (2 × 2 pixels), as if chosen from the photo library.
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP4z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==", "base64");
  await page.locator("#item-photo").setInputFiles({ name: "mug.png", mimeType: "image/png", buffer: png });
  await expect(sheet.getByRole("img", { name: "Photo of Mug" })).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Change photo" })).toBeVisible();
  await sheet.getByRole("button", { name: "Save" }).click();
  const photo = page.getByRole("img", { name: "Photo of Mug" });
  await expect(photo).toBeVisible();
  expect(await photo.getAttribute("src")).toMatch(/^data:image\/jpeg;base64,/); // shrunk and kept in this browser
  await page.reload();
  await expect(page.getByRole("img", { name: "Photo of Mug" })).toBeVisible();
  // Not a picture: refused politely.
  await page.getByRole("button", { name: "Edit" }).first().click();
  await page.locator("#item-photo").setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
  await expect(page.getByText("That file isn't a picture we can use. Try a JPEG or PNG.")).toBeVisible();
  await page.getByRole("dialog", { name: "Edit item" }).getByRole("button", { name: "Remove photo" }).click();
  await page.getByRole("dialog", { name: "Edit item" }).getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("img", { name: "Photo of Mug" })).toHaveCount(0);

  // Purchase details: empty boxes with example text only (placeholders), nothing to delete first.
  await page.getByRole("button", { name: "My claims" }).click();
  const anyBought = page.locator("li", { has: page.getByRole("switch", { name: "Bought" }) }).first();
  await anyBought.getByRole("switch", { name: "Bought" }).check();
  await anyBought.getByRole("button", { name: /Add details|Edit details/ }).click();
  const buy = page.getByRole("dialog", { name: "Purchase details" });
  await expect(buy.getByLabel("Link to what you bought")).toHaveValue("");
  await expect(buy.getByLabel("Link to what you bought")).toHaveAttribute("placeholder", "e.g. https://www.store.com/item");
  await expect(buy.getByLabel("Order or confirmation number")).toHaveAttribute("placeholder", "e.g. 112-4455667");
  await expect(buy.getByLabel(/Amount spent/)).toHaveAttribute("placeholder", "e.g. 24.99");
});

test("[GRP-06] TPM comments round P3: photo on off-list gifts, no photo heading, bought grouped below claimed", async ({ page, request }) => {
  const g = await seed.group("Order Family");
  await othersJoin(request, g.display, ["Ann", "Ben"]);
  await joinAs(page, g.display, "Pat");
  await page.getByRole("button", { name: "My claims" }).click();
  const ann = page.locator("[data-slot=card]", { has: page.getByRole("heading", { name: "For Ann" }) });
  // Off-list form has the same photo option.
  await ann.getByRole("button", { name: "Add something not on Ann's list" }).click();
  const off = page.getByRole("dialog", { name: "Something not on Ann's list" });
  await expect(off.getByRole("button", { name: "Add a photo" })).toBeVisible();
  await expect(off.getByText("Add a photo", { exact: true })).toHaveCount(1); // the button only, no heading
  await off.getByLabel("What is it?").fill("Lamp");
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP4z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==", "base64");
  await page.locator("#off-photo").setInputFiles({ name: "lamp.png", mimeType: "image/png", buffer: png });
  await expect(off.getByRole("img", { name: "Photo of Lamp" })).toBeVisible();
  await off.getByRole("button", { name: "Save" }).click();
  // Round P4: no thumbnails on My claims; the photo shows in the item pop-up only.
  await expect(ann.getByRole("img", { name: "Photo of Lamp" })).toHaveCount(0);
  await ann.getByRole("button", { name: "Lamp" }).click();
  await expect(page.getByRole("dialog", { name: "Lamp" }).getByRole("img", { name: "Photo of Lamp" })).toBeVisible();
  await page.keyboard.press("Escape");
  // Claimed first; ticking Bought moves an item into the Bought group below.
  const titles = () => ann.locator("li h3").allInnerTexts();
  const before = await titles();
  const first = before[0]!.replace(/^★?\s*/, "");
  // The move glides (tiles animate to their new places), unless the device asks for reduced motion (P3-3 re-opened).
  await page.evaluate(() => {
    const w = window as unknown as { __vt: number }; w.__vt = 0;
    const orig = Element.prototype.animate;
    Element.prototype.animate = function (...args: Parameters<Element["animate"]>) { w.__vt++; return orig.apply(this, args); };
  });
  await expect(ann.locator("li", { hasText: first })).toHaveAttribute("data-motion-id", /.+/);
  await ann.locator("li", { hasText: first }).getByRole("switch", { name: "Bought" }).check();
  await expect(ann.getByRole("heading", { name: /^Bought \(\d\)$/ })).toBeVisible();
  const animated = await page.evaluate(() => (window as unknown as { __vt: number }).__vt);
  expect(animated).toBeGreaterThan(0); // the moved tile (and the ones closing the gap) glide
  const after = await titles();
  expect(after.at(-1)).toContain(first);
  expect(await ann.getByRole("list", { name: "Still to buy" }).locator("li").count()).toBe(before.length - 1);
  // Reduced motion: no animation, the item still moves back up straight away.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await ann.locator("li", { hasText: first }).getByRole("switch", { name: "Bought" }).uncheck();
  expect(await page.evaluate(() => (window as unknown as { __vt: number }).__vt)).toBe(animated); // no new animations
  expect((await titles())[0]).toContain(first);
});

test("[GRP-07] TPM comments round P4: no list thumbnails on Everyone and My claims, gift icon in the pop-up, names back to 20 px, item edge", async ({ page, request }) => {
  const g = await seed.group("Edge Family");
  await othersJoin(request, g.display, ["Ann", "Ben"]);
  await joinAs(page, g.display, "Pat");
  await page.getByRole("button", { name: "Everyone" }).click();
  const ann = page.locator("[data-slot=card]", { has: page.getByRole("heading", { name: "Ann" }) });
  await expect(ann.locator("li").first()).toBeVisible();
  await expect(ann.locator("li img, li [role=img]")).toHaveCount(0); // no thumbnails in the list
  // Every item block has a clear edge and a teal bar on the left.
  const edge = await ann.locator("li.item-block").first().evaluate((el) => { const c = getComputedStyle(el); return { left: parseFloat(c.borderLeftWidth), color: c.borderLeftColor }; });
  expect(edge.left).toBeGreaterThanOrEqual(4);
  expect(edge.color).toBe("rgb(31, 78, 91)");
  // Names stay at 20 px (P4-3 re-opened by the TPM: back to the previous size).
  expect(await ann.getByRole("heading", { name: "Ann" }).evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBe(20);
  // An item without a photo shows a gift icon in its pop-up, and no "picture" placeholder.
  await ann.getByRole("button", { name: "Sample: Cookbook" }).first().click();
  const pop = page.getByRole("dialog", { name: "Sample: Cookbook" });
  await expect(pop.locator("svg.lucide-gift")).toBeVisible();
  await expect(pop.getByRole("img", { name: "Picture from the link" })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "My claims" }).click();
  await expect(page.locator("main li img, main li [role=img]")).toHaveCount(0);
});
