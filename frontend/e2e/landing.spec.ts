import { expect, test } from "@playwright/test";
import { collectBrowserErrors } from "./console";

test.describe("Public landing page", () => {
  test("serves the landing page with hardened headers and no browser errors", async ({ page }) => {
    const errors = collectBrowserErrors(page);
    const response = await page.goto("/");

    expect(response?.status()).toBe(200);
    expect(response?.headers()["x-powered-by"]).toBeUndefined();
    await expect(page).toHaveTitle("Career platform (development)");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex, nofollow",
    );
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("html")).toHaveAttribute("data-app-environment", "development");

    await page.waitForLoadState("networkidle");
    expect(errors).toEqual([]);
  });

  test("renders the reference structure with honest availability messaging", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Your career deserves its own intelligence.",
    );
    await expect(page.getByRole("banner")).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeVisible();
    for (const name of [
      "One place for your whole career",
      "How it will work",
      /Your career clarity/,
    ]) {
      await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
    }
    await expect(page.getByText("In development · not yet open for registration")).toBeVisible();
    await expect(page.getByText("Planned", { exact: true })).toHaveCount(6);
    await expect(page.getByText(/sign in/i)).toHaveCount(0);
  });

  test("in-page navigation reaches existing sections", async ({ page }, testInfo) => {
    await page.goto("/");
    if (testInfo.project.name.includes("mobile") || testInfo.project.name.includes("narrow")) {
      await page.getByRole("button", { name: "Open menu" }).click();
    }
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "How it works" })
      .click();
    await expect(page).toHaveURL(/#how-it-works$/);
    await expect(
      page.getByRole("heading", { level: 2, name: "How it will work" }),
    ).toBeInViewport();
  });

  test("does not link to development-only shells", async ({ page }) => {
    await page.goto("/");
    const hrefs = await page
      .locator("a[href]")
      .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
    for (const href of hrefs) {
      expect(href).not.toMatch(/^\/(career|employer|admin|design-system)/);
    }
  });
});
