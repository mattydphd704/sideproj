// UI-31: the brand theme (G57, docs/VISUAL_DESIGN.md) is applied in light and dark mode,
// and the heading font (AR-11) is served by the app itself.
import { expect, test } from "@playwright/test";

const TEAL = { light: "rgb(31, 78, 91)", dark: "rgb(134, 193, 204)" } as const;

for (const scheme of ["light", "dark"] as const) {
  test(`[UI-31] brand theme in ${scheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/");
    const mark = page.getByText("Gift Lists", { exact: true });
    await expect(mark).toBeVisible(); // C-HOME-01 wordmark
    expect(await mark.evaluate((el) => getComputedStyle(el).color)).toBe(TEAL[scheme]);
    expect(await mark.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/^"?Fraunces/);
    expect(await page.evaluate(async () => { await document.fonts.ready; return document.fonts.check('700 36px "Fraunces"'); })).toBe(true);
    const go = page.getByRole("button", { name: "Continue" });
    const css = await go.evaluate((el) => { const s = getComputedStyle(el); return { bg: s.backgroundColor, radius: parseFloat(s.borderTopLeftRadius), h: el.getBoundingClientRect().height }; });
    expect(css.bg).toBe(TEAL[scheme]);
    expect(css.radius).toBeGreaterThanOrEqual(css.h / 2 - 1); // pill
    expect(css.h).toBeGreaterThanOrEqual(48);
  });
}
