import { expect, test } from "@playwright/test";

/**
 * Visual regression baselines. Authoritative only in the pinned Playwright
 * container used by CI; see docs/TESTING_AND_CI.md before updating.
 */
test.describe("Visual regression @visual", () => {
  test("foundation page", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);

    await expect(page).toHaveScreenshot("foundation.png", { fullPage: true });
  });

  test("not-found page", async ({ page }) => {
    await page.goto("/this-route-does-not-exist");
    await expect(page.getByRole("heading", { level: 1, name: "404" })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);

    await expect(page).toHaveScreenshot("not-found.png", { fullPage: true });
  });
});
