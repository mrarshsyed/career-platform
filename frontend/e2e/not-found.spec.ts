import { expect, test } from "@playwright/test";

const UNKNOWN_ROUTES = ["/this-route-does-not-exist", "/career/unknown/deeply/nested"];

test.describe("Unknown routes", () => {
  for (const path of UNKNOWN_ROUTES) {
    test(`${path} returns the not-found page with HTTP 404`, async ({ page }) => {
      const response = await page.goto(path);

      expect(response?.status()).toBe(404);
      await expect(page.getByRole("heading", { level: 1, name: "404" })).toBeVisible();
      await expect(page.getByText("This page could not be found.")).toBeVisible();
      await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
        "content",
        /noindex/,
      );
      // The placeholder must not be served for unknown paths.
      await expect(page.getByText("Frontend foundation verification")).toHaveCount(0);
    });
  }
});
