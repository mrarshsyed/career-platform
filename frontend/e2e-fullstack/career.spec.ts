import { expect, test, type Page } from "@playwright/test";
import { apiFromPage, expectAccessible, manage, verifiedCandidate } from "./support";

/**
 * Package 4 browser acceptance (docs/package-4/ACCEPTANCE_TESTS.md) against the real
 * backend and the AI test provider. Synthetic accounts and profile facts only; the
 * role catalogue is the labelled fixture `fixture-roles-v1`.
 */

async function add(page: Page, section: string, values: Record<string, unknown>) {
  const response = await apiFromPage(page, "POST", `/me/profile/${section}`, values);
  expect(response.status).toBe(201);
}

function pathCard(page: Page, title: string) {
  return page
    .locator("div[aria-labelledby]")
    .filter({ has: page.getByRole("heading", { name: title, exact: true }) });
}

test("Career Home, Grow and the Career Agent follow the saved profile", async ({
  page,
}, testInfo) => {
  const email = await verifiedCandidate(page, "Robin Example", "p4");

  // An empty profile cannot support an estimate: say so instead of guessing.
  await expect(page.getByRole("heading", { name: "Where you are now" })).toBeVisible();
  await expect(page.getByText("Insufficient information").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Profile strength" })).toBeVisible();

  // Synthetic facts: one current data role whose description mentions Python, one skill.
  await add(page, "experience", {
    title: "Data Analyst",
    company: "Example Ltd",
    start_month: "2022-06",
    is_current: true,
    description: "Built weekly SQL reports and automated data checks in Python.",
  });
  await add(page, "skills", { name: "SQL", proficiency: "intermediate" });

  await page.reload();
  const level = page.locator("div").filter({
    has: page.getByRole("heading", { name: "Career level estimate" }),
  });
  await expect(page.getByText("Mid-level", { exact: true })).toBeVisible();
  await expect(level.getByText("Data Analyst at Example Ltd").first()).toBeVisible();
  await expect(page.getByText("Test fixture data", { exact: true })).toBeVisible();
  await expect(page.getByText(/not a score or a prediction of hiring/)).toBeVisible();
  await expectAccessible(page, testInfo, "career-home-analysis");

  // Grow: fixture-labelled paths; Python is mentioned in the experience, not listed.
  await page.getByRole("link", { name: "See career paths and your full plan" }).click();
  await expect(page).toHaveURL(/\/career\/grow$/);
  const senior = pathCard(page, "Senior Data Analyst");
  await expect(senior.getByText("Test fixture data", { exact: true })).toBeVisible();
  await expect(senior.getByText(/A common next step/)).toBeVisible();
  await expect(senior.locator('[data-group="mentioned"]').getByText("Python")).toBeVisible();
  await expect(
    senior.locator('[data-group="silent"]').getByText("Stakeholder management"),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your next steps" })).toBeVisible();
  await expectAccessible(page, testInfo, "career-grow");

  // A profile edit is reflected on the next read (no stored analysis).
  await add(page, "skills", { name: "Python", proficiency: "advanced" });
  await page.reload();
  await expect(senior.getByRole("heading", { name: "Senior Data Analyst" })).toBeVisible();
  await expect(senior.locator('[data-group="mentioned"]')).toHaveCount(0);
  await expect(senior.locator('[data-group="met"]')).toContainText("Python");

  // Career Agent: simulated, read-only, cites saved facts.
  await page.goto("/career/agent");
  await expect(page.getByText("Simulated answers")).toBeVisible();
  await page.getByLabel("Ask about your career").fill("What should I learn next?");
  await page.getByRole("button", { name: "Ask" }).click();
  const answers = page.getByRole("list", { name: "Answers" });
  await expect(answers.getByText(/^Simulated answer/).first()).toBeVisible();
  await expect(
    answers.getByText("Simulated answer: test provider, not a real AI model"),
  ).toBeVisible();
  await expectAccessible(page, testInfo, "career-agent-answer");

  // An answer built from an older profile is marked once the profile changes.
  await add(page, "languages", { name: "English", proficiency: "native" });
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByText(/Your profile changed after this answer/)).toBeVisible();

  // Over budget: the agent is unavailable and the form is disabled.
  manage("ai_budget", "set", "--scope", "user", "--user", email, "--limit", "0");
  await page.reload();
  await expect(page.getByText("The Career Agent is unavailable")).toBeVisible();
  await expect(page.getByLabel("Ask about your career")).toBeDisabled();
  await expect(page.getByRole("button", { name: "Ask" })).toBeDisabled();
  await expectAccessible(page, testInfo, "career-agent-unavailable");
});
