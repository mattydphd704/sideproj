// PROTO-01..12 and PROTO-20..37: every prototype scenario, walked exactly as its card's steps describe.
// Catches scenario cards and screens drifting apart (TPM review round 2).
import { expect, test, type Page } from "@playwright/test";
import { resolve } from "node:path";

const FILE = `file://${resolve("dist/prototype/prototype-local.html")}`;

let page: Page;
test.beforeAll(async ({ browser }) => {
  page = await browser.newPage();
  await page.goto(FILE);
});
test.afterAll(async () => { await page.close(); });

const ph = () => page.locator(".proto-screen");
const open = async (id: string) => {
  await page.locator(".proto-list-btn", { hasText: id }).click();
  await expect(page.locator(".proto-stage-bar")).toContainText(id);
};
const pin = async (id: string, v: string) => { const i = ph().locator(`input#${id}`); await i.click(); await i.pressSequentially(v); };
const see = (t: string) => expect(ph().getByText(t, { exact: false }).first()).toBeVisible();
const newPerson = async (name: string, a = "4321", b = "4321") => {
  await ph().locator("#added").selectOption("__new__");
  await ph().getByLabel("Your name").fill(name);
  await pin("pin", a); await pin("pin2", b);
};
const join = () => ph().getByRole("button", { name: "Join Smith Family" }).click();

test("[PROTO-01] SC-01 Join from an invite link", async () => {
  await open("SC-01"); await see("Join Smith Family");
  await newPerson("Morgan"); await see("PINs match."); await join(); await see("Signed in as Morgan");
});
test("[PROTO-02] SC-02 Type a group code", async () => {
  await open("SC-02");
  await ph().getByLabel("Group code").fill("ABCD-EFGH"); await ph().getByRole("button", { name: "Continue" }).click(); await see("That group code didn't work");
  await ph().getByLabel("Group code").fill("smth2345"); await ph().getByRole("button", { name: "Continue" }).click(); await see("Join Smith Family");
  await newPerson("Pat"); await join(); await see("Signed in as Pat");
});
test("[PROTO-03] SC-03 Join under a name the organiser added", async () => {
  await open("SC-03");
  await expect(ph().locator("#added option")).toHaveText(["Choose your name", "Alex", "Grandma", "Jo", "Sam", "Uncle Ray", "No, I'm new here"]);
  await ph().locator("#added").selectOption({ label: "Grandma" });
  await expect(ph().getByLabel("Your name")).toHaveCount(0);
  await pin("pin", "2468"); await pin("pin2", "2468"); await see("PINs match."); await join(); await see("Signed in as Grandma");
});
test("[PROTO-04] SC-04 Same name as someone already in the group", async () => {
  await open("SC-04"); await see("Join Smith Family");
  await ph().locator("#added").selectOption("Alex");
  await pin("spin", "9876"); await ph().getByRole("button", { name: "Sign in" }).click();
  await see("That PIN didn't match");
  await ph().getByRole("button", { name: "I don't have a PIN yet" }).click();
  await see("Then you're probably a different Alex");
  await ph().getByRole("button", { name: "Use a different name" }).click();
  await expect(ph().locator("#added")).toHaveValue("__new__");
  await ph().getByLabel("Your name").fill("Alex B");
  await pin("pin", "4321"); await pin("pin2", "4321"); await join();
  await see("Signed in as Alex B");
});
test("[PROTO-05] SC-05 Sign back in on a new device, using the hint", async () => {
  await open("SC-05"); await see("Join Smith Family");
  await ph().locator("#added").selectOption("Jo");
  await expect(ph().locator("input#pin")).toHaveCount(0);
  await ph().getByRole("button", { name: "Show my hint" }).click(); await see("Your hint: the garden gate");
  await pin("spin", "2580"); await ph().getByRole("button", { name: "Sign in" }).click(); await see("Welcome back, Jo!");
});
test("[PROTO-06] SC-06 Wrong PIN, then too many wrong PINs", async () => {
  await open("SC-06"); await ph().locator("#added").selectOption("Sam");
  await pin("spin", "0000"); await ph().getByRole("button", { name: "Sign in" }).click(); await see("That PIN didn't match");
  await ph().getByRole("button", { name: "I can't remember my PIN" }).click();
  await see("Your hint: the old house number"); await see("Ask the group organiser to reset it");
  for (let i = 0; i < 4; i++) { await pin("spin", "0000"); await ph().getByRole("button", { name: "Sign in" }).click(); await page.waitForTimeout(350); }
  await see("Too many wrong PINs"); await expect(ph().getByRole("button", { name: "Sign in" })).toBeDisabled();
});

test("[PROTO-15] SC-13 Types their name instead of choosing it", async () => {
  await open("SC-13");
  await ph().locator("#added").selectOption("__new__");
  await ph().getByLabel("Your name").fill("Alex"); await ph().getByLabel("Your name").blur();
  await see("There's already someone called Alex in Smith Family. Is that you?");
  await ph().getByRole("button", { name: "Yes, that's me" }).click();
  await expect(ph().locator("#added")).toHaveValue("Alex");
  await pin("spin", "1234"); await ph().getByRole("button", { name: "Sign in" }).click(); await see("Welcome back, Alex!");
});
test("[PROTO-09] SC-09 Start a new group (approved)", async () => {
  await open("SC-09"); await ph().getByRole("button", { name: "Start a new group" }).click();
  await ph().getByLabel("Group name").fill("Garcia Family"); await ph().getByLabel("Your name").fill("Rosa");
  await pin("npin", "1357"); await pin("npin2", "1357"); await see("PINs match.");
  await ph().getByRole("button", { name: "Send request" }).click(); await see("Waiting for approval");
  await page.getByRole("button", { name: "Approve request" }).click();
  await ph().getByRole("button", { name: "Check now" }).click(); await see("Signed in as Rosa");
});
test("[PROTO-10] SC-10 Start a new group (declined)", async () => {
  await open("SC-10"); await ph().getByRole("button", { name: "Start a new group" }).click();
  await ph().getByLabel("Group name").fill("Max's Mates"); await ph().getByLabel("Your name").fill("Max");
  await pin("npin", "2222"); await pin("npin2", "2222"); await ph().getByRole("button", { name: "Send request" }).click(); await see("Waiting for approval");
  await page.getByRole("button", { name: "Decline request" }).click();
  await ph().getByRole("button", { name: "Check now" }).click(); await see("Your request wasn't approved");
  await ph().getByRole("button", { name: "Send a new request" }).click(); await see("Start a new group");
});
test("[PROTO-07] SC-07 PIN typo while joining", async () => {
  await open("SC-07"); await newPerson("Robin", "1234", "9999");
  await see("The two PINs don't match. Try again.");
  for (let i = 0; i < 4; i++) await ph().locator("input#pin2").press("Backspace");
  await ph().locator("input#pin2").pressSequentially("1234"); await see("PINs match.");
});
test("[PROTO-08] SC-08 Broken invite link", async () => {
  await open("SC-08"); await see("This invite didn't work");
  await ph().getByRole("button", { name: "Enter a code" }).click();
  await ph().getByLabel("Group code").fill("SMTH-2345"); await ph().getByRole("button", { name: "Continue" }).click(); await see("Join Smith Family");
});
test("[PROTO-12] SC-12 Too many attempts from one network", async () => {
  await open("SC-12"); await ph().getByLabel("Group code").fill("ABCD-EFGH"); await ph().getByRole("button", { name: "Continue" }).click();
  await see("Too many attempts"); await expect(ph().getByRole("button", { name: "Continue" })).toBeDisabled();
});
test("[PROTO-00] every scenario card uses the shared group data and opens its start screen", async () => {
  const buttons = page.locator(".proto-list-btn");
  await expect(buttons).toHaveCount(36); // 12 Getting-in + 18 lists (SC-20 to SC-37) + 6 set-up and PIN (SC-38 to SC-43)
  for (let i = 0; i < 36; i++) {
    await buttons.nth(i).click();
    await expect(page.locator(".proto-side")).toContainText("How they arrive");
    await expect(page.locator(".proto-side")).toContainText("This browser");
    await expect(ph().locator("main")).toBeVisible();
  }
});

test("[PROTO-13] \"Works as expected\" puts a green check on the scenario and counts it", async () => {
  await open("SC-08");
  await page.getByRole("button", { name: "Works as expected" }).click();
  const btn = page.locator(".proto-list-btn", { hasText: "SC-08" });
  await expect(btn.getByLabel("Works as expected")).toBeVisible();
  await expect(page.locator(".proto-progress")).toContainText("1 of 36 working");
  await expect(page.locator(".proto-passed")).toContainText("Works as expected");
  await page.getByRole("button", { name: "Needs changes" }).click();
  await expect(btn.getByLabel("Works as expected")).toHaveCount(0);
  await expect(btn).toContainText("Fix");
});

test("[PROTO-14] A global change on the Join screen appears in every scenario that shows Join, and only those", async () => {
  await open("SC-01");
  await page.getByRole("button", { name: "Global change" }).click();
  await expect(page.locator("#flag-scope-screen")).toBeChecked();
  await expect(page.locator(".proto-card-active")).toContainText("SC-01, SC-02, SC-03, SC-05, SC-06, SC-13, SC-43, SC-04, SC-07, SC-08");
  await page.locator("#flag-note").fill("All error text should be bold");
  await page.getByRole("button", { name: "Save global change" }).click();
  for (const id of ["SC-03", "SC-07", "SC-05", "SC-13"]) {
    await open(id);
    await expect(page.locator(".proto-side")).toContainText("All error text should be bold");
  }
  for (const id of ["SC-12", "SC-09"]) {
    await open(id);
    await expect(page.locator(".proto-side")).not.toContainText("All error text should be bold");
  }
  // A scenario-only flag stays in its own scenario.
  await open("SC-02");
  await page.getByRole("button", { name: "Flag something" }).click();
  await ph().getByLabel("Group code").click();
  await page.locator("#flag-note").fill("Only for SC-02");
  await page.getByRole("button", { name: "Save flag" }).click();
  await open("SC-01");
  await expect(page.locator(".proto-side")).not.toContainText("Only for SC-02");
});

// ---------- MVP lists: SC-20 to SC-37 (UI_INTERACTION_MAPS §3.7, §6.2) ----------
const item = (name: string | RegExp) => ph().locator("li", { has: page.getByRole("heading", { name }) });
const other = (label: string) => page.locator(".proto-side").getByRole("button", { name: label }).click();
const addItem = () => ph().getByRole("button", { name: "Add item" }).first().click();
const sheet = (name: string) => ph().getByRole("dialog", { name });

test("[PROTO-20] SC-20 Add a first item, with a link", async () => {
  await open("SC-20"); await see("Nothing on your list yet");
  await addItem(); await sheet("Add item").getByLabel("What is it?").fill("Kettle");
  await sheet("Add item").locator("#item-link-0").fill("https://www.shop.example.com/kettle");
  await sheet("Add item").getByRole("button", { name: "Save" }).click();
  await expect(ph().getByRole("link", { name: /shop\.example\.com/ })).toBeVisible();
});
test("[PROTO-21] SC-21 Something like this, with 3 links", async () => {
  await open("SC-21"); await addItem();
  const s = sheet("Add item");
  await s.getByLabel("Something like this").check(); await s.getByLabel("What is it?").fill("Mug");
  await s.locator("#item-link-0").fill("https://a.example.com/1");
  await s.getByRole("button", { name: "Add another link" }).click(); await s.locator("#item-link-1").fill("https://b.example.com/2");
  await s.getByRole("button", { name: "Add another link" }).click(); await s.locator("#item-link-2").fill("https://c.example.com/3");
  await s.getByLabel("Describe it (optional)").fill("Big and blue");
  await s.getByRole("button", { name: "Save" }).click();
  await expect(item("Mug").getByRole("link")).toHaveCount(3); await see("Big and blue");
});
test("[PROTO-22] SC-22 An item only Alex and Jo can see", async () => {
  await open("SC-22"); await addItem();
  const s = sheet("Add item");
  await s.getByLabel("What is it?").fill("Surprise"); await s.getByLabel("Only these people").check();
  await expect(s.getByLabel("Grandma", { exact: true })).toHaveCount(0);
  await s.getByLabel("Alex", { exact: true }).check(); await s.getByLabel("Jo", { exact: true }).check();
  await s.getByRole("button", { name: "Save" }).click();
  await see("Only Alex and Jo can see this");
});
test("[PROTO-23] SC-23 Star and unstar", async () => {
  await open("SC-23");
  await expect(ph().locator("main li h3")).toHaveText(["Lamp", "Socks", "Book"]);
  await item("Book").getByRole("button", { name: "Really want" }).click();
  await expect(ph().locator("main li h3").first()).toHaveText(/Book/);
  await item(/Book/).getByRole("button", { name: "Really want" }).click();
  await expect(ph().locator("main li h3")).toHaveText(["Lamp", "Socks", "Book"]);
});
test("[PROTO-24] SC-24 Edit an item and who can see it", async () => {
  await open("SC-24");
  await item("Lamp").getByRole("button", { name: "Edit" }).click();
  const s = sheet("Edit item");
  await s.getByLabel("What is it?").fill("Desk lamp"); await s.getByLabel("Only these people").check(); await s.getByLabel("Jo", { exact: true }).check();
  await s.getByRole("button", { name: "Save" }).click();
  await see("Changes saved"); await see("Only Jo can see this");
});
test("[PROTO-25] SC-25 Remove an item, then restore it", async () => {
  await open("SC-25");
  await item("Lamp").getByRole("button", { name: "Remove", exact: true }).click();
  await ph().getByRole("alertdialog").getByRole("button", { name: "Remove" }).click();
  await see("Removed (you can restore these any time)");
  await ph().getByRole("button", { name: "Restore" }).click();
  await see("Item restored"); await expect(ph().getByRole("heading", { name: "Lamp" })).toBeVisible();
});
test("[PROTO-26] SC-26 Delete a removed item forever", async () => {
  await open("SC-26");
  await ph().getByRole("button", { name: "Delete forever" }).click();
  await ph().getByRole("alertdialog").getByRole("button", { name: "Delete forever" }).click();
  await see("Deleted forever"); await expect(ph().getByText("Old lamp")).toHaveCount(0);
});
test("[PROTO-27] SC-27 Every mistake on the item form", async () => {
  await open("SC-27"); await addItem();
  const s = sheet("Add item");
  await s.getByRole("button", { name: "Save" }).click(); await expect(s.getByText("Enter what it is.")).toBeVisible();
  await s.getByLabel("What is it?").fill("Camera"); await s.locator("#item-link-0").fill("not a link");
  await s.getByRole("button", { name: "Save" }).click(); await expect(s.getByText("That link doesn't look right", { exact: false })).toBeVisible();
  await s.locator("#item-link-0").fill(""); await s.getByLabel("Only these people").check();
  await s.getByRole("button", { name: "Save" }).click(); await expect(s.getByText("Choose at least one person.")).toBeVisible();
  await s.getByLabel("Close").click(); await see("Nothing on your list yet");
});
test("[PROTO-28] SC-28 Everyone: Sam's list, starred first", async () => {
  await open("SC-28");
  const sam = ph().locator("[data-slot=card]", { has: page.getByRole("heading", { name: "Sam" }) });
  await expect(sam.locator("li h3").first()).toHaveText(/Wireless headphones/);
  await expect(sam.getByText("Surprise for Alex")).toBeVisible();
  await sam.getByRole("button", { name: /Wireless headphones/ }).click();
  await expect(ph().getByRole("link", { name: "Open link · bestbuy.example.com" })).toBeVisible();
  await expect(ph().getByText("On Sam's list")).toBeVisible();
});
test("[PROTO-29] SC-29 Jo can't see an item shared only with Alex", async () => {
  await open("SC-29");
  const sam = ph().locator("[data-slot=card]", { has: page.getByRole("heading", { name: "Sam" }) });
  await expect(sam.locator("li")).toHaveCount(5); await expect(ph().getByText("Surprise for Alex")).toHaveCount(0);
});
test("[PROTO-30] SC-30 Get an item", async () => {
  await open("SC-30");
  await item("Wool scarf").getByRole("button", { name: "I'll get this" }).click();
  await expect(item("Wool scarf").getByText("You're getting this")).toBeVisible();
  await ph().getByRole("button", { name: "My claims" }).click();
  await expect(ph().locator("[data-slot=card]", { has: page.getByRole("heading", { name: "For Sam" }) }).getByText("Wool scarf")).toBeVisible();
});
test("[PROTO-31] SC-31 Someone was faster", async () => {
  await open("SC-31");
  await expect(item("Candle set").getByRole("button", { name: "I'll get this" })).toBeVisible();
  await other("Jo gets Candle set");
  await item("Candle set").getByRole("button", { name: "I'll get this" }).click();
  await see("Someone just said they'll get this. The list has been updated.");
  await expect(item("Candle set").getByText("Jo is getting this")).toBeVisible();
});
test("[PROTO-32] SC-32 Leave some for others (fair share)", async () => {
  await open("SC-32");
  await item("Wool scarf").getByRole("button", { name: "I'll get this" }).click();
  await see("You'd be getting 4 of Sam's 6 items");
  await ph().getByRole("alertdialog").getByRole("button", { name: "Cancel" }).click();
  await item("Wool scarf").getByRole("button", { name: "I'll get this" }).click();
  await ph().getByRole("alertdialog").getByRole("button", { name: "Get it anyway" }).click();
  await expect(item("Wool scarf").getByText("You're getting this")).toBeVisible();
  await ph().getByRole("button", { name: "My claims" }).click();
  await see("You have 4 of 6 items.");
});
test("[PROTO-33] SC-33 Bought, then change your mind", async () => {
  await open("SC-33");
  await item("Candle set").getByRole("switch", { name: "Bought" }).check();
  await see("Bought (1)"); await see("2 items · 1 bought");
  await item("Candle set").getByRole("button", { name: "I'm not getting this" }).click();
  await ph().getByRole("alertdialog", { name: "Are you sure?" }).getByRole("button", { name: "No, keep as claimed for Sam" }).click();
  await expect(item("Candle set")).toBeVisible();
});
test("[PROTO-34] SC-34 Sam changes an item Alex is getting", async () => {
  await open("SC-34");
  await other("Sam edits Candle set");
  await expect(item("Candle set, vanilla").getByText("Updated")).toBeVisible({ timeout: 8000 });
  await see("Sam changed this since you picked it.");
  await item("Candle set, vanilla").getByRole("button", { name: "Got it" }).click();
  await expect(item("Candle set, vanilla").getByText("Updated")).toHaveCount(0);
});
test("[PROTO-35] SC-35 Sam removes, then deletes, an item Alex is getting", async () => {
  await open("SC-35");
  await other("Sam removes Candle set");
  await expect(item("Candle set").getByText("Removed by Sam")).toBeVisible({ timeout: 8000 });
  await other("Sam deletes Candle set forever");
  await expect(ph().getByText("No longer on Sam's list")).toBeVisible({ timeout: 8000 });
  await ph().getByRole("button", { name: "Dismiss" }).click();
  await expect(ph().getByText("No longer on Sam's list")).toHaveCount(0);
});
test("[PROTO-36] SC-36 Something not on Jo's list", async () => {
  await open("SC-36");
  const jo = ph().locator("[data-slot=card]", { has: page.getByRole("heading", { name: "For Jo" }) });
  await jo.getByRole("button", { name: "Add something not on Jo's list" }).click();
  await sheet("Something not on Jo's list").getByLabel("What is it?").fill("Concert tickets");
  await sheet("Something not on Jo's list").getByRole("button", { name: "Save" }).click();
  await see("Added. Only you can see it."); await expect(jo.getByText("Not on their list")).toBeVisible();
});
test("[PROTO-37] SC-37 Another member's change appears by itself", async () => {
  await open("SC-37");
  await other("Jo adds Telescope");
  await expect(ph().getByRole("heading", { name: "Telescope" })).toBeVisible({ timeout: 8000 });
});

// ---------- prod-push1 additions: SC-38 to SC-43 (UI_INTERACTION_MAPS §7) ----------
test("[PROTO-38] SC-38 Ask for a group and save its code", async () => {
  await open("SC-38");
  await ph().getByRole("button", { name: "Start a new group" }).click();
  await ph().getByLabel("Group name").fill("Lee's Friends"); await ph().getByLabel("Your name").fill("Lee");
  await pin("npin", "1357"); await pin("npin2", "1357");
  await ph().getByRole("button", { name: "Send request" }).click();
  await see("Your group code"); await expect(ph().getByTestId("group-code")).toHaveText(/^[2-9A-Z]{4}-[2-9A-Z]{4}$/);
  await page.locator(".proto-side").getByRole("button", { name: "Approve request" }).click();
  await ph().getByRole("button", { name: "Check now" }).click();
  await expect(ph().getByRole("dialog", { name: "Add the people in your group?" })).toBeVisible();
});
test("[PROTO-39] SC-39 Use the code before it's approved", async () => {
  await open("SC-39");
  await ph().getByLabel("Group code").fill("FRND-2345"); await ph().getByRole("button", { name: "Continue" }).click();
  await see("This group is waiting for approval. Try again later.");
});
test("[PROTO-40] SC-40 Add the people in your group, then share the link", async () => {
  await open("SC-40");
  const s = ph().getByRole("dialog", { name: "Add the people in your group?" });
  await s.locator("#person-0").fill("Grandpa"); await s.locator("#person-1").fill("Mia"); await s.locator("#person-2").fill("Mia");
  await s.getByRole("button", { name: "Next" }).click(); await expect(s.getByText("You've typed Mia twice.")).toBeVisible();
  await s.locator("#person-2").fill(""); await s.getByRole("button", { name: "Next" }).click();
  const share = ph().getByRole("dialog", { name: "Share the link" });
  await expect(share.getByText("/j/FRND-2345", { exact: false })).toBeVisible();
  await share.getByLabel("Close").click();
  await ph().getByRole("button", { name: /People \(3\)/ }).click();
  await expect(ph().getByText("Not joined yet")).toHaveCount(2);
});
test("[PROTO-41] SC-41 Sign out of the group on a shared tablet", async () => {
  await open("SC-41");
  await ph().getByRole("button", { name: /People \(/ }).click();
  await ph().getByRole("button", { name: "Sign out of Smith Family on this device" }).click();
  await see("To get back in, you'll need the group code SMTH-2345 and your PIN.");
  await ph().getByRole("alertdialog").getByRole("button", { name: "Sign out" }).click();
  await expect(ph().getByLabel("Group code")).toBeVisible();
});
test("[PROTO-42] SC-42 Set a new PIN while signed in", async () => {
  await open("SC-42");
  await ph().getByRole("button", { name: /People \(/ }).click();
  await ph().getByRole("button", { name: "Set a new PIN" }).click();
  await pin("pin", "8642"); await pin("pin2", "8642");
  await ph().getByRole("dialog", { name: "Set a new PIN" }).getByRole("button", { name: "Save" }).click();
  await see("New PIN saved.");
});
test("[PROTO-43] SC-43 Ask for a PIN reset from a new phone", async () => {
  await open("SC-43");
  await ph().locator("#added").selectOption("Jo");
  await pin("spin", "1111"); await ph().getByRole("button", { name: "Sign in" }).click();
  await ph().getByRole("button", { name: "I can't remember my PIN" }).click();
  await ph().getByRole("button", { name: "Ask for a PIN reset" }).click();
  await see("Request sent.");
  await page.locator(".proto-side").getByRole("button", { name: "Approve PIN reset" }).click();
  await ph().locator("#added").selectOption("Alex"); await ph().locator("#added").selectOption("Jo");
  await see("Your PIN was reset. Create a new PIN.");
  await pin("pin", "4321"); await pin("pin2", "4321");
  await ph().getByRole("button", { name: "Sign in" }).click();
  await see("Signed in as Jo");
});
