import { expect, test, type Page } from "@playwright/test";
import { collectBrowserErrors } from "./console";

const preview = (page: Page) => page.getByTestId("studio-preview");

/** Milliseconds from a CSS time (the production CSS minifier rewrites 200ms as .2s). */
function toMs(value: string): number {
  const number = Number.parseFloat(value);
  return value.trim().endsWith("ms") ? number : number * 1000;
}

async function cssVar(page: Page, testId: string, name: string) {
  return page
    .getByTestId(testId)
    .evaluate(
      (element, variable) => getComputedStyle(element).getPropertyValue(variable).trim(),
      name,
    );
}

test.describe("Design System Studio (D-018)", () => {
  test("renders every foundation section without errors and is not indexable", async ({ page }) => {
    const errors = collectBrowserErrors(page);
    const response = await page.goto("/design-system");
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle("Design System Studio · Career platform (development)");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex, nofollow",
    );
    await expect(
      page.getByRole("heading", { level: 1, name: "Design System Studio" }),
    ).toBeVisible();
    for (const name of [
      "Brand",
      "Token layers",
      "Color",
      "Typography",
      "Density",
      "Motion",
      "Direction (RTL and LTR)",
      "AI visual language",
      "Radius, elevation and spacing",
    ]) {
      await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
    }
    await expect(page.getByText("Internal · development builds only")).toBeVisible();
    // Explicit readiness instead of "networkidle" (IMP-045: WebKit under CI load could
    // miss the idle window). Errors are still collected through the full page load and
    // web-font loading, which are the page's last requests.
    await page.waitForLoadState("load");
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    expect(errors).toEqual([]);
  });

  test("shows every AI state with a text label and no confidence values", async ({ page }) => {
    await page.goto("/design-system");
    const section = page.getByTestId("section-ai");
    for (const label of [
      "AI-generated",
      "Inferred",
      "Verified evidence",
      "Uncertain",
      "Recommendation",
      "Processing",
      "Human oversight",
    ]) {
      await expect(section.getByText(label, { exact: true })).toBeVisible();
    }
    expect(await section.innerText()).not.toMatch(/\d+\s?%/);
  });

  test("serves the brand favicon generated from the configuration", async ({ page, request }) => {
    await page.goto("/");
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute("href", "/brand/icon.svg");
    const response = await request.get("/brand/icon.svg");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/svg+xml");
    expect(await response.text()).toContain(">CP</text>");
  });
});

test.describe("Direction and language (D-014)", () => {
  test("mirrors the preview for Arabic and uses the Arabic font stack", async ({ page }) => {
    const errors = collectBrowserErrors(page);
    await page.goto("/design-system");
    await expect(preview(page)).toHaveAttribute("dir", "ltr");
    const startLtr = await page.getByTestId("direction-start").boundingBox();
    const rowLtr = await page.getByTestId("direction-row").boundingBox();

    await page.getByRole("radio", { name: "Arabic (RTL)" }).check();
    await expect(preview(page)).toHaveAttribute("dir", "rtl");
    expect(await preview(page).evaluate((element) => getComputedStyle(element).direction)).toBe(
      "rtl",
    );
    await expect(page.getByTestId("type-scale")).toHaveAttribute("lang", "ar");

    const startRtl = await page.getByTestId("direction-start").boundingBox();
    const rowRtl = await page.getByTestId("direction-row").boundingBox();
    expect(startLtr && rowLtr && startRtl && rowRtl).toBeTruthy();
    if (startLtr && rowLtr && startRtl && rowRtl) {
      // The start item sits at the left edge in LTR and the right edge in RTL.
      expect(startLtr.x - rowLtr.x).toBeLessThan(rowLtr.width / 2);
      expect(startRtl.x - rowRtl.x).toBeGreaterThan(rowRtl.width / 2);
    }

    const specimen = page.getByTestId("specimen-ar");
    const { family, arabicVar, lineHeight, fontSize } = await specimen.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        family: style.fontFamily,
        arabicVar: getComputedStyle(document.documentElement)
          .getPropertyValue("--font-noto-sans-arabic")
          .trim(),
        lineHeight: Number.parseFloat(style.lineHeight),
        fontSize: Number.parseFloat(style.fontSize),
      };
    });
    expect(arabicVar).not.toBe("");
    const unquote = (value: string) => value.replace(/["']/g, "").trim();
    expect(unquote(family).startsWith(unquote(arabicVar.split(",")[0] ?? "missing"))).toBe(true);
    expect(lineHeight / fontSize).toBeGreaterThan(1.6);
    await expect
      .poll(() =>
        page.evaluate(() =>
          [...document.fonts].some(
            (font) => font.status === "loaded" && /arabic/i.test(font.family),
          ),
        ),
      )
      .toBe(true);
    expect(errors).toEqual([]);
  });

  test("keeps the English specimen left-to-right with the Latin font", async ({ page }) => {
    await page.goto("/design-system");
    const specimen = page.getByTestId("specimen-en");
    await expect(specimen).toHaveAttribute("dir", "ltr");
    const family = await specimen.evaluate((element) => getComputedStyle(element).fontFamily);
    expect(family.toLowerCase()).toContain("inter");
  });
});

test.describe("Density (D-015)", () => {
  const coarse = (page: Page) => page.evaluate(() => matchMedia("(pointer: coarse)").matches);

  test("uses the experience default and explicit overrides", async ({ page }) => {
    await page.goto("/design-system");
    const control = page.getByTestId("density-control");
    const height = async () => (await control.boundingBox())?.height ?? 0;
    const isCoarse = await coarse(page);

    // Candidate: comfortable, 44 px.
    // Heights are polled: the attribute and custom property change before the control's
    // layout settles (re-render and transition), so a single immediate read can race (IMP-054).
    await expect.poll(height).toBeCloseTo(44, 0);

    await page.getByRole("radio", { name: "Super Admin" }).check();
    await expect(preview(page)).toHaveAttribute("data-experience", "admin");
    await expect(page.getByTestId("density-summary")).toContainText("Compact");
    expect(await cssVar(page, "studio-preview", "--density-control-height")).toBe("2rem");
    // Compact is 32 px with a fine pointer but never below 44 px on touch screens.
    await expect.poll(height).toBeCloseTo(isCoarse ? 44 : 32, 0);

    await page.getByRole("radio", { name: "Employer" }).check();
    expect(await cssVar(page, "studio-preview", "--density-control-height")).toBe("2.5rem");
    await expect.poll(height).toBeCloseTo(isCoarse ? 44 : 40, 0);

    await page.getByRole("radio", { name: "Comfortable" }).check();
    await expect(preview(page)).toHaveAttribute("data-density", "comfortable");
    await expect.poll(height).toBeCloseTo(44, 0);
  });

  test("keeps every interactive studio control at least 24 px tall", async ({ page }) => {
    await page.goto("/design-system");
    await page.getByRole("radio", { name: "Compact" }).check();
    const minimum = (await coarse(page)) ? 44 : 24;
    const targets = page.locator("main button, main input, [data-testid=studio-controls] label");
    const count = await targets.count();
    expect(count).toBeGreaterThan(10);
    for (let index = 0; index < count; index += 1) {
      const box = await targets.nth(index).boundingBox();
      expect(box?.height ?? 0, `target ${String(index)}`).toBeGreaterThanOrEqual(minimum - 0.5);
    }
  });
});

test.describe("Motion (D-016)", () => {
  test("collapses durations when the system asks for reduced motion", async ({ page }) => {
    // The project default is reducedMotion: "reduce".
    await page.goto("/design-system");
    expect(toMs(await cssVar(page, "studio-preview", "--motion-overlay-enter-duration"))).toBe(0);
    await expect(page.getByTestId("motion-status")).toContainText("Reduced motion is active");
    await expect(page.getByTestId("processing-static")).toBeVisible();
  });

  test.describe("without a reduced-motion preference", () => {
    test.use({ reducedMotion: "no-preference" });

    test("uses context durations, and the studio Reduce control overrides them", async ({
      page,
    }) => {
      await page.goto("/design-system");
      expect(toMs(await cssVar(page, "studio-preview", "--motion-overlay-enter-duration"))).toBe(
        200,
      );
      expect(toMs(await cssVar(page, "studio-preview", "--motion-hover-duration"))).toBe(150);
      await expect(page.getByTestId("motion-status")).toContainText("Full motion");
      await expect(page.getByTestId("processing-static")).toHaveCount(0);

      await page.getByTestId("control-motion").getByRole("radio", { name: "Reduce" }).check();
      await expect(preview(page)).toHaveAttribute("data-motion", "reduce");
      expect(toMs(await cssVar(page, "studio-preview", "--motion-overlay-enter-duration"))).toBe(0);
      await expect(page.getByTestId("processing-static")).toBeVisible();
    });
  });
});

test.describe("Studio responsive rendering", () => {
  for (const width of [320, 768, 1280, 1920]) {
    test(`does not scroll horizontally at ${String(width)}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/design-system");
      await page.getByRole("radio", { name: "Arabic (RTL)" }).check();
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    });
  }
});
