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
  test("foundation page has no accessibility violations", async ({ page }, testInfo) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const results = await analyse(page, testInfo);

    // Guard against a vacuous pass: axe must actually have evaluated rules.
    expect(results.passes.length).toBeGreaterThan(10);
    expect(summarise(results.violations)).toEqual([]);
  });

  test("not-found page has no serious or critical violations", async ({ page }, testInfo) => {
    await page.goto("/this-route-does-not-exist");
    await expect(page.getByRole("heading", { level: 1, name: "404" })).toBeVisible();

    const results = await analyse(page, testInfo);
    const blocking = results.violations.filter(
      (violation) => violation.impact === "serious" || violation.impact === "critical",
    );

    expect(results.passes.length).toBeGreaterThan(5);
    expect(summarise(blocking)).toEqual([]);
  });

  test("foundation page is keyboard reachable without traps", async ({ page }) => {
    await page.goto("/");
    // The placeholder has no interactive controls: Tab must not get trapped and
    // focus must end up back on the document, not on a hidden element.
    await page.keyboard.press("Tab");
    const focused = await page.evaluate(() => document.activeElement?.tagName ?? "NONE");
    expect(["BODY", "HTML"]).toContain(focused);
  });
});
