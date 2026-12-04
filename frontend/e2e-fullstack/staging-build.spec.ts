import { expect, test } from "@playwright/test";

test.describe("staging build route exclusion", () => {
  for (const path of [
    "/design-system",
    "/design-system/components",
    "/design-system/previews/career",
    "/design-system/previews/admin/security",
  ]) {
    test(`${path} does not exist`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(404);
      await expect(page.locator("[data-preview-marker]")).toHaveCount(0);
    });
  }

  for (const path of ["/career", "/employer/jobs", "/admin"]) {
    test(`${path} is protected`, async ({ page }) => {
      await page.goto(path);
      expect(new URL(page.url()).pathname).toBe("/sign-in");
    });
  }

  test("the API is reachable on the frontend origin and sends a request ID", async ({
    request,
  }) => {
    const response = await request.get("/api/v1/health");
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
    expect(response.headers()["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
  });
});
