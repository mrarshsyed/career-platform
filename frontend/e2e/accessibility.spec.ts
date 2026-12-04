import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";

// WCAG 2.0, 2.1 and 2.2 levels A and AA, plus axe best practices.
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa", "best-practice"];

async function analyse(page: Page, testInfo: TestInfo) {
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  await testInfo.attach("axe-results.json", {
    body: JSON.stringify(results, null, 2),
    contentType: "application/json",
  });
  return results;
}

function summarise(violations: Awaited<ReturnType<AxeBuilder["analyze"]>>["violations"]) {
  return violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    nodes: violation.nodes.map((node) => node.target.join(" ")),
  }));
}

test.describe("Accessibility (axe-core)", () => {
  for (const theme of ["light", "dark"] as const) {
    for (const path of [
      "/",
      "/design-system/previews/career",
      "/design-system/previews/career/opportunities",
      "/design-system/previews/employer/pipeline",
      "/design-system/previews/admin/security",
    ]) {
      test(`${path} has no accessibility violations in the ${theme} theme`, async ({
        page,
      }, testInfo) => {
        await page.emulateMedia({ colorScheme: theme });
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await page.evaluate(() => document.fonts.ready);

        const results = await analyse(page, testInfo);

        // Guard against a vacuous pass: axe must actually have evaluated rules.
        expect(results.passes.length).toBeGreaterThan(10);
        expect(summarise(results.violations)).toEqual([]);
      });
    }
  }

  test("shell 404 and open overlays have no violations", async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 800, height: 900 });
    await page.goto("/design-system/previews/admin/not-a-real-section");
    await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
    expect(summarise((await analyse(page, testInfo)).violations)).toEqual([]);

    await page.getByRole("button", { name: "Open navigation" }).click();
    await expect(page.getByRole("dialog", { name: "Super Admin" })).toBeVisible();
    expect(summarise((await analyse(page, testInfo)).violations)).toEqual([]);
  });

  test("component gallery has no violations", async ({ page }, testInfo) => {
    await page.goto("/design-system/components");
    await expect(page.getByRole("heading", { level: 1, name: "Shared components" })).toBeVisible();
    const results = await analyse(page, testInfo);
    expect(results.passes.length).toBeGreaterThan(15);
    expect(summarise(results.violations)).toEqual([]);
  });

  test("toast messages are announced through the polite Status messages region", async ({
    page,
  }) => {
    await page.goto("/design-system/components");
    const region = page.getByRole("region", { name: "Status messages" });
    await expect(region).toHaveAttribute("aria-live", "polite");
    await expect(page.getByRole("region", { name: "Notifications" })).toHaveCount(0);
    await page.getByRole("button", { name: "Show success toast" }).click();
    await expect(region.getByText("Saved")).toBeVisible();
  });

  for (const theme of ["light", "dark"] as const) {
    test(`branded not-found page has no violations in the ${theme} theme`, async ({
      page,
    }, testInfo) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto("/this-route-does-not-exist");
      await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
      const results = await analyse(page, testInfo);
      expect(results.passes.length).toBeGreaterThan(5);
      expect(summarise(results.violations)).toEqual([]);
    });

    test(`global error fallback has no violations in the ${theme} theme`, async ({
      page,
    }, testInfo) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto("/design-system/error-fallback");
      await expect(
        page.getByRole("heading", { level: 1, name: "Something went wrong" }),
      ).toBeVisible();
      const results = await analyse(page, testInfo);
      expect(results.passes.length).toBeGreaterThan(5);
      expect(summarise(results.violations)).toEqual([]);
    });
  }

  for (const theme of ["light", "dark"] as const) {
    test(`design system studio has no violations in the ${theme} theme`, async ({
      page,
    }, testInfo) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.goto("/design-system");
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await page.evaluate(() => document.fonts.ready);

      const results = await analyse(page, testInfo);
      expect(results.passes.length).toBeGreaterThan(15);
      expect(summarise(results.violations)).toEqual([]);
    });
  }

  test("design system studio has no violations in RTL at compact density", async ({
    page,
  }, testInfo) => {
    await page.goto("/design-system");
    await page.getByRole("radio", { name: "Arabic (RTL)" }).check();
    await page.getByRole("radio", { name: "Compact" }).check();
    await expect(page.getByTestId("studio-preview")).toHaveAttribute("dir", "rtl");

    const results = await analyse(page, testInfo);
    expect(summarise(results.violations)).toEqual([]);
  });

  test("studio controls are keyboard operable", async ({ page }, testInfo) => {
    test.skip(
      testInfo.project.use.isMobile === true,
      "Touch-emulated projects have no hardware keyboard focus model",
    );
    await page.goto("/design-system");
    const dark = page
      .getByRole("group", { name: "Theme (whole page)" })
      .getByRole("radio", { name: "Dark" });
    await page
      .getByRole("group", { name: "Theme (whole page)" })
      .getByRole("radio", { name: "System" })
      .focus();
    // Arrow keys move between radios in a group and select them (native behaviour).
    await page.keyboard.press("ArrowLeft");
    await expect(dark).toBeChecked();
    await expect(dark).toBeFocused();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });

  test("landing page focus order starts with the skip link and has visible focus", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.use.isMobile === true,
      "Touch-emulated projects have no hardware keyboard focus model",
    );
    await page.goto("/");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
    await page.keyboard.press("Tab");
    const outline = await page.evaluate(() => {
      const element = document.activeElement;
      return element ? getComputedStyle(element).outlineStyle : "none";
    });
    expect(outline).not.toBe("none");
  });
});
