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

  test("/register follows the backend registration switch at request time", async ({
    page,
    request,
  }) => {
    // Guards against the page being prerendered at build time (a permanent 404 or 200).
    const { open } = (await (await request.get("/api/v1/auth/registration")).json()) as {
      open: boolean;
    };
    const response = await page.goto("/register");
    expect(response?.status()).toBe(open ? 200 : 404);
    // The full-stack backend runs DJANGO_ENV=development, where registration is open.
    expect(open).toBe(true);
  });

  test("the API is reachable on the frontend origin and sends a request ID", async ({
    request,
  }) => {
    const response = await request.get("/api/v1/health");
    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
    expect(response.headers()["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
  });
});
