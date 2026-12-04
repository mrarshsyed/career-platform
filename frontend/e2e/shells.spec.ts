import { expect, test, type Page } from "@playwright/test";
import { collectBrowserErrors } from "./console";

const SHELLS = [
  {
    area: "candidate",
    home: "/design-system/previews/career",
    section: "/design-system/previews/career/opportunities",
    heading: "Opportunities",
  },
  {
    area: "employer",
    home: "/design-system/previews/employer",
    section: "/design-system/previews/employer/pipeline",
    heading: "Recruitment pipeline",
  },
  {
    area: "admin",
    home: "/design-system/previews/admin",
    section: "/design-system/previews/admin/security",
    heading: "Security and audit",
  },
] as const;

const isNarrow = (projectName: string) =>
  projectName.includes("mobile") || projectName.includes("narrow");

async function expectNoHorizontalOverflow(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth, "page must not scroll horizontally").toBeLessThanOrEqual(clientWidth);
}

test.describe("Application shell previews (Design System Studio, development build)", () => {
  for (const shell of SHELLS) {
    test(`${shell.area}: renders, labels the preview and shows an unavailable state`, async ({
      page,
    }) => {
      const errors = collectBrowserErrors(page);
      const response = await page.goto(shell.section);
      expect(response?.status()).toBe(200);

      await expect(page.locator(`[data-experience="${shell.area}"]`)).toBeVisible();
      await expect(page.getByRole("note").first()).toContainText("Development build only");
      await expect(page.getByRole("heading", { level: 1, name: shell.heading })).toBeVisible();
      await expect(
        page.getByRole("heading", { level: 2, name: `${shell.heading} is not available yet` }),
      ).toBeVisible();
      await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
        "content",
        /noindex/,
      );
      await expectNoHorizontalOverflow(page);
      await page.waitForLoadState("networkidle");
      expect(errors).toEqual([]);
    });

    test(`${shell.area}: unknown sections return a genuine 404`, async ({ page }) => {
      const response = await page.goto(`${shell.home}/not-a-real-section`);
      expect(response?.status()).toBe(404);
      await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
    });
  }

  test("candidate: desktop top navigation or mobile bottom navigation, with the current page marked", async ({
    page,
  }, testInfo) => {
    await page.goto("/design-system/previews/career");
    const narrow = isNarrow(testInfo.project.name) || (page.viewportSize()?.width ?? 0) < 1024;
    const visible = page.getByRole("navigation", {
      name: narrow ? "Candidate mobile" : "Candidate",
      exact: true,
    });
    const hidden = page.getByRole("navigation", {
      name: narrow ? "Candidate" : "Candidate mobile",
      exact: true,
    });
    await expect(visible).toBeVisible();
    await expect(hidden).toBeHidden();
    await expect(visible.getByRole("link", { name: "Career Home" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    await visible.getByRole("link", { name: "Grow" }).click();
    await expect(page).toHaveURL(/\/career\/grow$/);
    await expect(page.getByRole("heading", { level: 1, name: "Grow" })).toBeVisible();
    await expect(visible.getByRole("link", { name: "Grow" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    for (const name of ["Search", "Career Inbox", "Notifications"]) {
      await expect(page.getByRole("link", { name, exact: true })).toBeVisible();
    }
  });

  test("candidate: the mobile bottom navigation does not cover the content", async ({
    page,
  }, testInfo) => {
    test.skip(
      !isNarrow(testInfo.project.name) && (page.viewportSize()?.width ?? 0) >= 1024,
      "Bottom navigation is shown below the lg breakpoint only",
    );
    await page.goto("/design-system/previews/career");
    await page.evaluate(() => {
      window.scrollTo(0, document.body.scrollHeight);
    });
    const nav = await page.getByRole("navigation", { name: "Candidate mobile" }).boundingBox();
    const state = await page.locator('[data-state="unavailable"]').boundingBox();
    expect(nav && state).toBeTruthy();
    if (nav && state) expect(state.y + state.height).toBeLessThanOrEqual(nav.y);
  });

  test("workspaces: sidebar from lg, navigation drawer below it", async ({ page }) => {
    await page.goto("/design-system/previews/employer");
    const wide = (page.viewportSize()?.width ?? 0) >= 1024;
    const sidebar = page
      .getByRole("complementary")
      .getByRole("navigation", { name: "Employer navigation" });
    const menuButton = page.getByRole("button", { name: "Open navigation" });
    if (wide) {
      await expect(sidebar).toBeVisible();
      await expect(menuButton).toBeHidden();
      await sidebar.getByRole("link", { name: /Interviews/ }).click();
    } else {
      await expect(sidebar).toBeHidden();
      await menuButton.click();
      const drawer = page.getByRole("dialog", { name: "Employer" });
      await expect(drawer).toBeVisible();
      await drawer.getByRole("link", { name: /Interviews/ }).click();
      await expect(drawer).toBeHidden();
    }
    await expect(page).toHaveURL(/\/employer\/interviews$/);
    await expect(page.getByRole("heading", { level: 1, name: "Interviews" })).toBeVisible();
  });

  test("density follows the experience: comfortable, standard, compact", async ({ page }) => {
    const heights: Record<string, number> = {};
    for (const shell of SHELLS) {
      await page.goto(shell.home);
      heights[shell.area] = await page
        .locator(`[data-experience="${shell.area}"]`)
        .evaluate((element) =>
          parseFloat(getComputedStyle(element).getPropertyValue("--density-control-height")),
        );
    }
    expect(heights).toEqual({ candidate: 2.75, employer: 2.5, admin: 2 });
  });
});

test.describe("Keyboard and focus", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(
      testInfo.project.use.isMobile === true,
      "Touch-emulated projects have no hardware keyboard focus model",
    );
  });

  test("skip link is the first stop and moves focus to the main content", async ({ page }) => {
    await page.goto("/design-system/previews/career");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to main content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page.locator("#main-content")).toBeFocused();
  });

  test("account menu opens with the keyboard and Escape returns focus", async ({ page }) => {
    await page.goto("/design-system/previews/admin");
    const trigger = page.getByRole("button", { name: "Account menu" });
    await trigger.focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("menuitem", { name: "Account" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("navigation drawer traps focus, closes with Escape and restores focus", async ({ page }) => {
    await page.setViewportSize({ width: 800, height: 900 });
    await page.goto("/design-system/previews/admin");
    const opener = page.getByRole("button", { name: "Open navigation" });
    await opener.click();
    const drawer = page.getByRole("dialog", { name: "Super Admin" });
    await expect(drawer).toBeVisible();
    // The page behind a modal drawer must not scroll.
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe(
      "hidden",
    );
    let landedInside = 0;
    for (let index = 0; index < 20; index += 1) {
      await page.keyboard.press("Tab");
      // A modal dialog keeps focus inside itself; browsers may also pass focus to their
      // own UI (document.activeElement is then <body>), but never to page content behind it.
      const placement = await drawer.evaluate((element) =>
        element.contains(document.activeElement)
          ? "inside"
          : document.activeElement === document.body
            ? "browser"
            : "behind",
      );
      expect(placement, "focus must not reach content behind the modal drawer").not.toBe("behind");
      if (placement === "inside") landedInside += 1;
    }
    // Guard against a false pass where focus sat in browser chrome for every press.
    expect(landedInside).toBeGreaterThan(0);
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(opener).toBeFocused();
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe(
      "hidden",
    );
  });
});

test.describe("Themes, direction and motion", () => {
  test("shells follow the dark theme", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/design-system/previews/admin");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    const background = await page
      .locator("body")
      .evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(background).not.toBe("rgb(255, 255, 255)");
  });

  test("layouts mirror in RTL without horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/design-system/previews/employer");
    await page.evaluate(() => {
      document.documentElement.dir = "rtl";
      document.documentElement.lang = "ar";
    });
    const aside = await page.getByRole("complementary").boundingBox();
    expect(aside).not.toBeNull();
    if (aside) expect(aside.x + aside.width).toBeGreaterThan(1200);
    await expectNoHorizontalOverflow(page);
  });

  test("reduced motion removes transition durations; full motion keeps them", async ({ page }) => {
    await page.goto("/design-system/previews/career/grow");
    const link = page.locator('a[aria-current="page"]').first();
    const duration = () => link.evaluate((element) => getComputedStyle(element).transitionDuration);
    // Engines serialise the reduced-motion duration (0.01ms) differently: Chromium "1e-05s",
    // Firefox and WebKit "0.00001s". Compare the numeric value rather than the string.
    const seconds = (value: string) => Number.parseFloat(value);
    expect(seconds(await duration())).toBeLessThanOrEqual(0.0001);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    expect(await duration()).toBe("0.15s");
  });
});
