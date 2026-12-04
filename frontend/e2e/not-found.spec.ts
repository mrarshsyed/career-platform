import { expect, test, type Page } from "@playwright/test";

async function expectNoHorizontalOverflow(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth, "page must not scroll horizontally").toBeLessThanOrEqual(clientWidth);
}

// Paths under /career, /employer and /admin redirect anonymous callers to sign-in (Package 2A).
const UNKNOWN_ROUTES = ["/this-route-does-not-exist", "/unknown/deeply/nested"];
const DESCRIPTION =
  "The page you are looking for may have moved, been removed, or is temporarily unavailable.";

test.describe("Unknown routes (branded 404, IMP-042)", () => {
  for (const path of UNKNOWN_ROUTES) {
    test(`${path} returns the branded not-found page with HTTP 404`, async ({ page }) => {
      const response = await page.goto(path);

      expect(response?.status()).toBe(404);
      await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
      await expect(page.getByText(DESCRIPTION)).toBeVisible();
      await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
        "content",
        /noindex/,
      );
      // Branded: the public header with the configured logo, and no default Next.js page.
      await expect(page.getByRole("banner")).toBeVisible();
      await expect(page.getByText("This page could not be found.")).toHaveCount(0);
      // The placeholder must not be served for unknown paths.
      await expect(page.getByText("Frontend foundation verification")).toHaveCount(0);
    });
  }

  test("Back to home leads to the landing page", async ({ page }) => {
    await page.goto("/this-route-does-not-exist");
    await page.getByRole("main").getByRole("link", { name: "Back to home" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole("heading", { level: 1, name: /Your career deserves/ }),
    ).toBeVisible();
  });

  test("follows the dark theme", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/this-route-does-not-exist");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    const background = await page
      .locator("body")
      .evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(background).not.toBe("rgb(255, 255, 255)");
  });

  test("mirrors in RTL without horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/this-route-does-not-exist");
    await page.evaluate(() => {
      document.documentElement.dir = "rtl";
      document.documentElement.lang = "ar";
    });
    const logo = await page.getByRole("banner").getByRole("link").first().boundingBox();
    expect(logo).not.toBeNull();
    // The header logo starts on the right in RTL.
    if (logo) expect(logo.x).toBeGreaterThan(390 / 2);
    await expectNoHorizontalOverflow(page);
  });
});

test.describe("Global error fallback (controlled studio harness)", () => {
  const HARNESS = "/design-system/error-fallback";

  test("shows the approved wording, retries and returns home safely", async ({ page }) => {
    await page.goto(HARNESS);
    await expect(
      page.getByRole("heading", { level: 1, name: "Something went wrong" }),
    ).toBeVisible();
    await expect(
      page.getByText("We encountered an unexpected problem. Please try again."),
    ).toBeVisible();
    const harness = page.getByTestId("global-error-harness");
    await expect(harness).toHaveAttribute("data-retry-count", "0");
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(harness).toHaveAttribute("data-retry-count", "1");
    await page.getByRole("link", { name: "Back to home" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(
      page.getByRole("heading", { level: 1, name: /Your career deserves/ }),
    ).toBeVisible();
  });

  test("follows the dark theme and mirrors in RTL", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(HARNESS);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.evaluate(() => {
      document.documentElement.dir = "rtl";
    });
    await expectNoHorizontalOverflow(page);
    const retry = await page.getByRole("button", { name: "Try again" }).boundingBox();
    const home = await page.getByRole("link", { name: "Back to home" }).boundingBox();
    expect(retry).not.toBeNull();
    expect(home).not.toBeNull();
    // Both actions share a row; the primary one comes first in reading order, so in RTL it
    // sits to the right of the secondary one.
    expect(Math.abs((retry?.y ?? 0) - (home?.y ?? 0))).toBeLessThan(4);
    expect(retry?.x ?? 0).toBeGreaterThan(home?.x ?? 0);
  });
});
