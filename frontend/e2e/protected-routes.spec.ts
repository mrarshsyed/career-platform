import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Route boundary without a backend (Package 2A). Anonymous callers never receive
 * protected shell content; a session the backend cannot confirm fails closed.
 * The signed-in journeys run in the full-stack suite (e2e-fullstack/).
 */

const PROTECTED = ["/career", "/career/opportunities", "/employer/pipeline", "/admin/security"];

test.describe("Protected areas", () => {
  for (const path of PROTECTED) {
    test(`${path} redirects anonymous callers to sign-in with a safe next path`, async ({
      page,
    }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      const url = new URL(page.url());
      expect(url.pathname).toBe("/sign-in");
      expect(url.searchParams.get("next")).toBe(path);
      await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible();
      await expect(page.locator("[data-experience]")).toHaveCount(0);
    });
  }

  test("an unconfirmable session fails closed without shell content", async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([{ name: "cp_session", value: "not-a-real-session", url: baseURL }]);
    await page.goto("/employer");
    await expect(
      page.getByRole("heading", { level: 1, name: "Service unavailable" }),
    ).toBeVisible();
    await expect(page.locator("[data-experience]")).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Employer navigation" })).toHaveCount(0);
  });
});

test.describe("Authentication pages", () => {
  for (const [path, heading] of [
    ["/sign-in", "Sign in"],
    ["/verify-email", "Verify your email"],
    ["/password-reset", "Reset your password"],
    ["/password-reset/confirm", "Choose a new password"],
    ["/mfa", "Two-factor authentication"],
  ] as const) {
    test(`${path} renders, is not indexed and has no accessibility violations`, async ({
      page,
    }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
      await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
        "content",
        /noindex/,
      );
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa"])
        .analyze();
      expect(results.violations.map((violation) => violation.id)).toEqual([]);
    });
  }

  test("/register fails closed with a 404 when the backend cannot confirm registration is open", async ({
    page,
  }) => {
    // This suite runs without a backend. The full-stack suite covers open registration.
    const response = await page.goto("/register");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Create account" })).toHaveCount(0);
  });

  test("a password-reset link without a token explains what to do", async ({ page }) => {
    await page.goto("/password-reset/confirm");
    await expect(page.getByText("This link cannot be used")).toBeVisible();
    await expect(page.getByRole("link", { name: "Request a new link" })).toHaveAttribute(
      "href",
      "/password-reset",
    );
  });
});
