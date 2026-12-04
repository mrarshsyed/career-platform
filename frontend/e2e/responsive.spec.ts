import { expect, test, type Page } from "@playwright/test";

async function expectNoHorizontalOverflow(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth, "page must not scroll horizontally").toBeLessThanOrEqual(clientWidth);
}

async function expectMainContentWithinViewport(page: Page) {
  const viewport = page.viewportSize();
  expect(viewport).not.toBeNull();
  const box = await page.getByRole("main").boundingBox();
  expect(box).not.toBeNull();
  if (viewport && box) {
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
  }
}

test.describe("Responsive rendering", () => {
  test("fits the project's viewport without horizontal scrolling", async ({ page }) => {
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await expectMainContentWithinViewport(page);
  });

  // WCAG 2.2 SC 1.4.10 (Reflow) requires content to work at 320 CSS px wide.
  for (const width of [320, 375, 768, 1024, 1440, 1920]) {
    for (const path of [
      "/",
      "/design-system/previews/career",
      "/design-system/previews/employer",
      "/design-system/previews/admin",
      "/sign-in",
      "/this-route-does-not-exist",
      "/design-system/error-fallback",
    ]) {
      test(`${path} reflows at ${String(width)}px wide`, async ({ page }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(path);

        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await expectNoHorizontalOverflow(page);
        await expectMainContentWithinViewport(page);
      });
    }
  }

  test("caps the landing content width on wide screens", async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto("/");

    const box = await page.locator("#capabilities > div").boundingBox();
    expect(box).not.toBeNull();
    // max-w-7xl = 80rem = 1280px, centred.
    expect(box?.width).toBe(1280);
    expect(Math.round((box?.x ?? 0) * 2 + (box?.width ?? 0))).toBe(1920);
  });
});
