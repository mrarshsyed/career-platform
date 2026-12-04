import { expect, test } from "@playwright/test";
import { collectBrowserErrors } from "./console";

test.describe("Foundation page", () => {
  test("serves the placeholder with hardened headers", async ({ page }) => {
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

  test("renders the labelled development placeholder content", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("note")).toContainText(
      "Development placeholder. Not a product screen.",
    );
    await expect(
      page.getByRole("heading", { level: 1, name: "Frontend foundation verification" }),
    ).toBeVisible();
    await expect(page.getByRole("main").getByRole("listitem")).toHaveText([
      "Next.js App Router renders a server component",
      "Strict TypeScript and the @/* path alias resolve",
      "Tailwind CSS utilities are applied",
      "Typed public environment configuration is loaded",
    ]);
    await expect(page.getByTestId("app-environment")).toHaveText("development");
  });

  test("applies Tailwind CSS utilities", async ({ page }) => {
    await page.goto("/");

    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toHaveCSS("font-weight", "600");

    // The placeholder note uses border-amber-400 / bg-amber-50: neither may be
    // the browser default (transparent background, no border).
    const note = page.getByRole("note");
    await expect(note).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(note).toHaveCSS("border-top-style", "solid");
    await expect(note).toHaveCSS("border-top-width", "1px");
  });
});
