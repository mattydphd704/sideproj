// prod-push1 additions (UI_INTERACTION_MAPS §7): UI-32 to UI-36.
import { expect, test, type Browser, type Page } from "@playwright/test";
import { seed } from "./seed";
import { expectNoSideScroll, typePin } from "./helpers";

test.beforeEach(async () => { await seed.clearRateLimits(); });

async function askForGroup(page: Page, groupName: string, name = "Pat", pin = "1357") {
  await page.goto("/new");
  await page.getByLabel("Group name").fill(groupName);
  await page.getByLabel("Your name").fill(name);
  await typePin(page, "npin", pin); await typePin(page, "npin2", pin);
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByText("Waiting for approval")).toBeVisible();
  return (await page.getByTestId("group-code").innerText()).trim();
}
async function freshPage(browser: Browser) { const ctx = await browser.newContext(); return ctx.newPage(); }
const groupIdOf = (page: Page) => new URL(page.url()).pathname.split("/")[2]!;

test("[UI-32] The code is given when you ask; 'waiting' before approval; code + name + PIN on another device after (§7.1) @desktop", async ({ page, browser }) => {
  const code = await askForGroup(page, "Code Family");
  await expect(page.getByText("Save this code and your PIN.", { exact: false })).toBeVisible();
  await expectNoSideScroll(page);
  const other = await freshPage(browser);
  await other.goto("/");
  await other.getByLabel("Group code").fill(code);
  await other.getByRole("button", { name: "Continue" }).click();
  await expect(other.getByText("This group is waiting for approval. Try again later.")).toBeVisible();
  await other.goto(`/j/${code}`);
  await expect(other.getByText("This group is waiting for approval. Try again later.")).toBeVisible();
  await seed.approve(await seed.latestRequestId("Code Family"));
  await other.goto(`/j/${code}`);
  await other.locator("#added").selectOption("Pat");
  await typePin(other, "spin", "1357");
  await other.getByRole("button", { name: "Sign in" }).click();
  await expect(other.getByText("Signed in as Pat")).toBeVisible();
});

test("[UI-33] The creator adds names, then shares the link; a named person picks their name and makes a PIN (§7.2) @desktop", async ({ page, browser }) => {
  const code = await askForGroup(page, "Names Family");
  await seed.approve(await seed.latestRequestId("Names Family"));
  await page.getByRole("button", { name: "Check now" }).click();
  const sheet = page.getByRole("dialog", { name: "Add the people in your group?" });
  await expect(sheet).toBeVisible(); // asked the first time the creator is alone in the group
  await expect(sheet.locator("input")).toHaveCount(5);
  await sheet.getByRole("button", { name: "Add more" }).click();
  await expect(sheet.locator("input")).toHaveCount(10);
  await sheet.locator("#person-0").fill("Grandma");
  await sheet.locator("#person-1").fill("pat");
  await sheet.getByRole("button", { name: "Next" }).click();
  await expect(sheet.getByText("pat is already in this group.")).toBeVisible();
  await sheet.locator("#person-1").fill("Uncle Ray");
  await sheet.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("Added 2 people. Share the link so they can join.")).toBeVisible();
  const share = page.getByRole("dialog", { name: "Share the link" });
  await expect(share.getByText(`/j/${code}`, { exact: false })).toBeVisible();
  await share.getByLabel("Close").click();
  await expect(page.getByRole("button", { name: "Add people" })).toBeVisible(); // + next to People, creator only
  // Grandma opens the link, finds her name, makes her own PIN.
  const gm = await freshPage(browser);
  await gm.goto(`/j/${code}`);
  await gm.locator("#added").selectOption("Grandma");
  await typePin(gm, "pin", "2468"); await typePin(gm, "pin2", "2468");
  await gm.getByRole("button", { name: /^Join / }).click();
  await expect(gm.getByText("Signed in as Grandma")).toBeVisible();
  await expect(gm.getByRole("button", { name: "Add people" })).toHaveCount(0); // not the creator
  await expect(gm.getByRole("dialog", { name: "Add the people in your group?" })).toHaveCount(0);
});

test("[UI-34] Sign out of this group on this device, with the code reminder (§7.3)", async ({ page }) => {
  const code = await askForGroup(page, "Out Family");
  await seed.approve(await seed.latestRequestId("Out Family"));
  await page.getByRole("button", { name: "Check now" }).click();
  await page.getByRole("dialog", { name: "Add the people in your group?" }).getByRole("button", { name: "Not now" }).click();
  await page.getByRole("button", { name: /People \(1\)/ }).click();
  await page.getByRole("button", { name: "Sign out of Out Family on this device" }).click();
  const q = page.getByRole("alertdialog", { name: "Sign out of Out Family?" });
  await expect(q.getByText(`To get back in, you'll need the group code ${code} and your PIN.`)).toBeVisible();
  await q.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByText("Signed out of Out Family")).toBeVisible();
  await expect(page.getByLabel("Group code")).toBeVisible();
  // Not asked again to add names after "Not now"; and the code + PIN get back in.
  await page.goto(`/j/${code}`);
  await page.locator("#added").selectOption("Pat");
  await typePin(page, "spin", "1357");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Signed in as Pat")).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Add the people in your group?" })).toHaveCount(0);
});

test("[UI-35] Set a new PIN on a signed-in device (§7.4 A)", async ({ page, browser }) => {
  const code = await askForGroup(page, "Pin Family");
  await seed.approve(await seed.latestRequestId("Pin Family"));
  await page.getByRole("button", { name: "Check now" }).click();
  await page.getByRole("button", { name: "Not now" }).click();
  await page.getByRole("button", { name: /People \(1\)/ }).click();
  await page.getByRole("button", { name: "Set a new PIN" }).click();
  await typePin(page, "pin", "8642"); await typePin(page, "pin2", "8642");
  await page.getByRole("dialog", { name: "Set a new PIN" }).getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("New PIN saved. Use it next time you sign in on another device.")).toBeVisible();
  const other = await freshPage(browser);
  await other.goto(`/j/${code}`);
  await other.locator("#added").selectOption("Pat");
  await typePin(other, "spin", "8642");
  await other.getByRole("button", { name: "Sign in" }).click();
  await expect(other.getByText("Signed in as Pat")).toBeVisible();
});

test("[UI-36] Ask for a PIN reset from a new device; after approval only that device can create the new PIN (§7.4 B)", async ({ page, browser }) => {
  const code = await askForGroup(page, "Reset Family");
  await seed.approve(await seed.latestRequestId("Reset Family"));
  await page.getByRole("button", { name: "Check now" }).click();
  await page.getByRole("button", { name: "Not now" }).click();
  const gid = groupIdOf(page);
  const lost = await freshPage(browser);
  await lost.goto(`/j/${code}`);
  await lost.locator("#added").selectOption("Pat");
  await typePin(lost, "spin", "0000");
  await lost.getByRole("button", { name: "Sign in" }).click();
  await lost.getByRole("button", { name: "I can't remember my PIN" }).click();
  await lost.getByRole("button", { name: "Ask for a PIN reset" }).click();
  await expect(lost.getByText("Request sent. The organiser will reset your PIN.", { exact: false })).toBeVisible();
  await seed.adminResetPin(gid, "Pat");
  // A stranger with the code and the name can't use the reset.
  const stranger = await freshPage(browser);
  await stranger.goto(`/j/${code}`);
  await stranger.locator("#added").selectOption("Pat");
  await typePin(stranger, "spin", "1111");
  await stranger.getByRole("button", { name: "Sign in" }).click();
  await expect(stranger.getByText("That PIN didn't match.", { exact: false })).toBeVisible();
  // The device that asked creates the new PIN.
  await lost.goto(`/j/${code}`);
  await lost.locator("#added").selectOption("Pat");
  await expect(lost.getByText("Your PIN was reset. Create a new PIN.")).toBeVisible();
  await typePin(lost, "pin", "5555"); await typePin(lost, "pin2", "5555");
  await lost.getByRole("button", { name: "Sign in" }).click();
  await expect(lost.getByText("Signed in as Pat")).toBeVisible();
});
