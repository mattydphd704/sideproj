// Dev comment tool in the browser (TEST_PLAN §2.10a, docs/DEV_REVIEW.md §3).
// The local server has the tool switched off (as every non-dev environment does), so these tests
// stand in for its four endpoints. The endpoints themselves are covered by test/api/review.test.ts.
import { expect, test, type Page } from "@playwright/test";
import { expectNoSideScroll } from "./helpers";

type Sent = Record<string, unknown>;
async function enableTool(page: Page, existing: Sent[] = []) {
  const sent: Sent[] = [];
  const actions: string[] = [];
  await page.route("**/api/review/config", (r) => r.fulfill({ json: { enabled: true, noteMax: 1000 } }));
  await page.route("**/api/review/comments", async (r) => {
    if (r.request().method() === "POST") {
      const body = r.request().postDataJSON() as Sent;
      sent.push(body);
      return r.fulfill({ status: 201, json: { comment: { ...body, id: `c${sent.length}`, state: "open", status: "open", screen: body.screenLabel } } });
    }
    return r.fulfill({ json: { comments: existing } });
  });
  await page.route("**/api/review/comments/*/*", async (r) => {
    actions.push(new URL(r.request().url()).pathname);
    return r.fulfill({ json: { comment: { ...existing[0], state: "confirmed" } } });
  });
  return { sent, actions };
}

test("[REV-08] tap an element, comment on it; the tapped button isn't pressed @desktop", async ({ page }) => {
  const { sent } = await enableTool(page);
  let lookups = 0;
  page.on("request", (q) => { if (q.url().includes("/api/groups/lookup")) lookups++; });
  await page.goto("/");
  await page.getByRole("button", { name: "Comments" }).click();
  await page.getByRole("button", { name: "Tap something" }).click();
  await expect(page.getByText("Tap the part you want to comment on")).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();
  expect(lookups).toBe(0); // picking, not pressing
  const dialog = page.getByRole("dialog", { name: "Review comments" });
  await expect(dialog.getByText('"Continue"')).toBeVisible();
  await expect(dialog.getByText("C-HOME-08")).toBeVisible();
  await dialog.getByRole("button", { name: "Question" }).click();
  await dialog.getByLabel("Global: every screen in the app").check();
  await dialog.getByLabel("What should change?").fill("Should this say Next?");
  await dialog.getByRole("button", { name: "Send global comment" }).click();
  await expect(page.getByText("Comment sent")).toBeVisible();
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ kind: "question", scope: "all", screenKey: "home", path: "/", element: "Continue", copyId: "C-HOME-08", note: "Should this say Next?" });
  expect(String(sent[0]!.appVersion)).not.toBe("");
});

test("[REV-09] whole-screen comments, and re-checking a resolved comment", async ({ page }) => {
  const resolved = {
    id: "r1", kind: "change", scope: "here", screenKey: "home", screen: "Home", path: "/", element: "Continue", copyId: "C-HOME-08",
    note: "Make it bigger", status: "done", state: "recheck", resolution: "Button is now full width", author: "Pat", reopened: 0,
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
  };
  const { sent, actions } = await enableTool(page, [resolved]);
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Comments, 1 to re-check" })).toBeVisible();
  await page.getByRole("button", { name: "Comments, 1 to re-check" }).click();
  const dialog = page.getByRole("dialog", { name: "Review comments" });
  await expect(dialog.getByText("Please re-check")).toBeVisible();
  await expect(dialog.getByText("Button is now full width")).toBeVisible();
  await expectNoSideScroll(page); // NFR-1 with the panel open
  await dialog.getByRole("button", { name: "Confirmed" }).click();
  await expect.poll(() => actions).toEqual(["/api/review/comments/r1/confirm"]);

  await dialog.getByRole("button", { name: "Whole screen" }).click();
  await expect(dialog.getByText('"(whole screen)"')).toBeVisible();
  await dialog.getByLabel("What should change?").fill("Too much empty space at the top");
  await dialog.getByRole("button", { name: "Send global comment" }).click(); // whole screen defaults to "everywhere this screen appears"
  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toMatchObject({ scope: "screen", element: "(whole screen)", copyId: null });
});

test("[REV-10] no Comment button where the tool is off", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Continue" })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Comments/ })).toHaveCount(0);
});

test("[REV-11] Review changes: goes to each resolved comment, points at it, and confirms or re-opens @desktop", async ({ page }) => {
  const base = { kind: "change", scope: "here", screenKey: "home", screen: "Home", path: "/", copyId: "C-HOME-08", status: "done", state: "recheck",
    author: "Pat", reopened: 0, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  const existing = [
    { ...base, id: "r1", element: "Continue", note: "Make it bigger", resolution: "Button is now full width" },
    { ...base, id: "r2", element: "Gone text", note: "Reword this", resolution: "Reworded" },
  ];
  const { actions } = await enableTool(page, existing);
  await page.route("**/api/review/comments/*/reopen", async (r) => {
    actions.push(new URL(r.request().url()).pathname + " " + (r.request().postDataJSON() as { note: string }).note);
    return r.fulfill({ json: { comment: { ...existing[1], state: "open" } } });
  });
  await page.goto("/new");
  await page.getByRole("button", { name: "Comments, 2 to re-check" }).click();
  await expect(page.getByText("2 changes are ready for you to check.")).toBeVisible();
  await page.getByRole("button", { name: "Review changes" }).click();
  const panel = page.getByRole("dialog", { name: "Review changes" });
  await expect(panel).toContainText("Review changes · 1 of 2");
  await expect(panel).toContainText("Make it bigger");
  await expect(panel).toContainText("Done: Button is now full width");
  await expect(page).toHaveURL(/\/$/); // took me to the screen the comment was on
  await expect(page.locator(".review-target")).toHaveText("Continue"); // and points at the element
  await panel.getByRole("button", { name: "Confirmed" }).click();
  await expect.poll(() => actions).toContain("/api/review/comments/r1/confirm");
  await expect(panel).toContainText("Review changes · 2 of 2");
  await expect(panel).toContainText("That exact text isn't on the screen any more");
  await panel.getByRole("button", { name: "Still not right" }).click();
  await panel.getByLabel("What's still not right?").fill("Still reads oddly");
  await panel.getByRole("button", { name: "Re-open" }).click();
  await expect.poll(() => actions).toContain("/api/review/comments/r2/reopen Still reads oddly");
  await expect(page.getByRole("dialog", { name: "Review changes" })).toContainText("All reviewed");
});

test("[REV-12] C5: the tester theme switch cycles Device → Light → Dark and is remembered; C6: on a wide screen the panel sits down the right edge, beside the app", async ({ page }) => {
  await enableTool(page);
  await page.setViewportSize({ width: 1398, height: 749 });
  await page.goto("/");
  const sw = page.getByRole("button", { name: /^Theme: Device/ });
  await expect(sw).toBeVisible();
  await sw.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: /^Theme: Light/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(14, 23, 25)");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByRole("button", { name: /^Theme: Dark/ }).click();
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", /.+/);
  // The switch doesn't sit on top of the Comment button.
  const a = (await page.getByRole("button", { name: /^Theme:/ }).boundingBox())!;
  const b = (await page.getByRole("button", { name: "Comments" }).boundingBox())!;
  expect(a.x + a.width).toBeLessThan(b.x);
  // C6: panel on the right, not over the app's card.
  await page.getByRole("button", { name: "Comments" }).click();
  const panel = (await page.getByRole("dialog", { name: "Review comments" }).boundingBox())!;
  const card = (await page.locator("main").first().boundingBox())!;
  expect(panel.x + panel.width).toBeGreaterThanOrEqual(1397);
  expect(panel.height).toBeGreaterThan(700);
  expect(panel.x).toBeGreaterThanOrEqual(card.x + card.width - 1);
});

test("[REV-13] C6: on a phone the panel stays a bottom sheet", async ({ page }) => {
  await enableTool(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Comments" }).click();
  const panel = (await page.getByRole("dialog", { name: "Review comments" }).boundingBox())!;
  expect(panel.y + panel.height).toBeGreaterThanOrEqual(843);
  expect(panel.y).toBeGreaterThan(100);
  await expectNoSideScroll(page);
});
