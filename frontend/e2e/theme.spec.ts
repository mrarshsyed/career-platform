import { expect, test, type Page } from "@playwright/test";
import { collectBrowserErrors } from "./console";

const STORAGE_KEY = "cp-theme-preference";
const LIGHT_BG = "rgb(255, 255, 255)"; // neutral-0
const DARK_BG = "rgb(12, 10, 9)"; // neutral-950

/**
 * Records the theme attribute at the moment <body> is first inserted, i.e.
 * before anything in the body can be painted and long before hydration.
 */
async function recordThemeAtFirstBody(page: Page) {
  await page.addInitScript(() => {
    const record = () => {
      (window as unknown as { __themeAtBody?: string | null }).__themeAtBody =
        document.documentElement.getAttribute("data-theme");
    };
    const observer = new MutationObserver(() => {
      if ((document.body as HTMLElement | null) !== null) {
        record();
        observer.disconnect();
      }
    });
    observer.observe(document, { childList: true, subtree: true });
  });
}

const themeAtBody = (page: Page) =>
  page.evaluate(() => (window as unknown as { __themeAtBody?: string | null }).__themeAtBody);

const bodyBackground = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);

test.describe("Theme (D-013)", () => {
  test("defaults to the light system preference", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(page.locator("html")).toHaveAttribute("data-theme-preference", "system");
    expect(await bodyBackground(page)).toBe(LIGHT_BG);
  });

  test("follows a dark system preference before first paint", async ({ page }) => {
    await recordThemeAtFirstBody(page);
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/");
    expect(await themeAtBody(page)).toBe("dark");
    expect(await bodyBackground(page)).toBe(DARK_BG);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme)).toBe(
      "dark",
    );
  });

  test("applies a stored preference before first paint, overriding the system", async ({
    page,
  }) => {
    await recordThemeAtFirstBody(page);
    await page.addInitScript((key) => {
      localStorage.setItem(key, "dark");
    }, STORAGE_KEY);
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    expect(await themeAtBody(page)).toBe("dark");
    expect(await bodyBackground(page)).toBe(DARK_BG);
  });

  test("persists a choice made in the studio across reloads without hydration errors", async ({
    page,
  }) => {
    const errors = collectBrowserErrors(page);
    await page.goto("/design-system");
    await page
      .getByRole("group", { name: "Theme (whole page)" })
      .getByRole("radio", { name: "Dark" })
      .check();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBe("dark");

    await recordThemeAtFirstBody(page);
    await page.reload();
    expect(await themeAtBody(page)).toBe("dark");
    await expect(
      page.getByRole("group", { name: "Theme (whole page)" }).getByRole("radio", { name: "Dark" }),
    ).toBeChecked();
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    await page.waitForLoadState("networkidle");
    expect(errors).toEqual([]);
  });

  test("follows live system changes while set to System", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/design-system");
    await expect(
      page
        .getByRole("group", { name: "Theme (whole page)" })
        .getByRole("radio", { name: "System" }),
    ).toBeChecked();
    await page.emulateMedia({ colorScheme: "dark" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.emulateMedia({ colorScheme: "light" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  });

  test("synchronises the preference across tabs", async ({ context }) => {
    const first = await context.newPage();
    const second = await context.newPage();
    await first.goto("/design-system");
    await second.goto("/");
    await expect(second.locator("html")).toHaveAttribute("data-theme", "light");
    await first
      .getByRole("group", { name: "Theme (whole page)" })
      .getByRole("radio", { name: "Dark" })
      .check();
    await expect(second.locator("html")).toHaveAttribute("data-theme", "dark");
  });

  test("falls back to the system theme when the script cannot run", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, colorScheme: "dark" });
    const page = await context.newPage();
    await page.goto("/");
    expect(await page.locator("html").getAttribute("data-theme")).toBeNull();
    expect(await bodyBackground(page)).toBe(DARK_BG);
    await context.close();
  });
});
