import { expect, test, type Browser, type Page } from "@playwright/test";
import {
  apiFromPage,
  enrollMfa,
  expectAccessible,
  linkFromMail,
  manage,
  PASSWORD,
  setPasswordFromLink,
  signIn,
  uniqueEmail,
  verifiedCandidate,
} from "./support";

/**
 * Package 6C (docs/package-6c/ACCEPTANCE_TESTS.md): a platform admin without the
 * AI-management permission sees a notice; an operator grants `manage_ai`; the admin,
 * in the same session, sees the effective gateway state and usage by feature, turns
 * the emergency switch off (a candidate's next question is refused before any provider
 * call and counted as refused), turns it back on, and sets the platform and candidate
 * budgets. The AI test provider only; synthetic accounts.
 */

interface Overview {
  gateway: { effective_enabled: boolean };
  usage: {
    features: {
      task: string;
      requests: number;
      succeeded: number;
      refused: { gateway_disabled: number };
    }[];
  };
  limits: { platform_monthly: { months: { month: string; current: boolean }[] } };
}

async function adminPage(browser: Browser, email: string): Promise<Page> {
  const context = await browser.newContext();
  const page = await context.newPage();
  await setPasswordFromLink(page, await linkFromMail(email, "/password-reset/confirm"));
  await signIn(page, email, PASSWORD);
  await expect(page).toHaveURL(/\/mfa$/);
  await enrollMfa(page);
  await expect(page).toHaveURL(/\/admin$/);
  return page;
}

async function overview(page: Page): Promise<Overview> {
  const response = await apiFromPage(page, "GET", "/admin/ai");
  expect(response.status).toBe(200);
  return response.body as Overview;
}

function agentFigures(body: Overview) {
  const row = body.usage.features.find((f) => f.task === "career.agent_answer");
  expect(row).toBeDefined();
  return row ?? { requests: 0, succeeded: 0, refused: { gateway_disabled: 0 } };
}

async function ask(page: Page) {
  return apiFromPage(page, "POST", "/me/career/agent/questions", {
    question: "What should I learn next?",
  });
}

test("AI controls: effective state, emergency switch, budgets and usage by feature", async ({
  browser,
}, testInfo) => {
  const admin = uniqueEmail("p6c-admin");
  manage("provision_platform_admin", "--email", admin, "--name", "Ari Operator");
  const page = await adminPage(browser, admin);

  // 1. Without the grant: a notice, no data and no controls.
  await page.goto("/admin/ai");
  await expect(page.getByRole("heading", { name: "AI management" })).toBeVisible();
  await expect(page.getByText("AI management permission required")).toBeVisible();
  await expect(page.getByRole("button", { name: /emergency switch/ })).toHaveCount(0);

  // 2. An operator grants the permission; the same session sees the controls.
  manage("grant_platform_permission", "--email", admin, "--permission", "manage_ai");
  await page.reload();
  await expect(page.getByText("Test provider", { exact: true })).toBeVisible();
  await expect(page.getByText("Enabled", { exact: true })).toBeVisible();
  await expect(page.getByText("Global, shared by all AI features")).toBeVisible();
  await expect(page.getByText("Per candidate, shared by all AI features")).toBeVisible();

  const candidateContext = await browser.newContext();
  const candidate = await candidateContext.newPage();
  try {
    await verifiedCandidate(candidate, "Casey Example", "p6c");
    const before = agentFigures(await overview(page));

    // 3. A candidate question reaches the test provider and is counted.
    expect((await ask(candidate)).status).toBe(200);
    await page.reload();
    const usage = page.getByRole("table", { name: "Usage by AI feature" });
    await expect(usage.getByRole("row", { name: /Career Agent answers/ })).toContainText("Shared");
    await expect(usage.getByRole("row", { name: /CV extraction/ })).toBeVisible();
    const afterAnswer = agentFigures(await overview(page));
    expect(afterAnswer.requests).toBe(before.requests + 1);
    expect(afterAnswer.succeeded).toBe(before.succeeded + 1);

    // 4. Turn the emergency switch off (reason and confirmation required).
    await page.getByLabel(/Reason for the change/).fill("Synthetic incident drill");
    await page.getByRole("button", { name: "Turn emergency switch off" }).click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toContainText("refused before any provider is called");
    await dialog.getByRole("button", { name: "Turn emergency switch off" }).click();
    await expect(page.getByText("Emergency switch turned off.")).toBeVisible();
    await expect(page.getByText("Disabled by the emergency switch")).toBeVisible();
    await expect(page.getByText("Disabled", { exact: true })).toBeVisible();

    // The candidate's next question is refused before the provider and counted as refused.
    const refused = await ask(candidate);
    expect(refused.status).toBe(503);
    expect(refused.body).toMatchObject({ error: { fields: { reason: "ai_disabled" } } });
    const afterRefusal = agentFigures(await overview(page));
    expect(afterRefusal.requests).toBe(afterAnswer.requests + 1);
    expect(afterRefusal.succeeded).toBe(afterAnswer.succeeded);
    expect(afterRefusal.refused.gateway_disabled).toBe(afterAnswer.refused.gateway_disabled + 1);
    await page.reload();
    await expect(page.getByRole("list", { name: "Recent changes" })).toContainText(
      "Emergency switch turned off by Ari Operator",
    );
    await expectAccessible(page, testInfo, "admin-ai-disabled");

    // 5. Turn it back on.
    await page.getByLabel(/Reason for the change/).fill("Synthetic drill complete");
    await page.getByRole("button", { name: "Turn emergency switch on" }).click();
    await page
      .getByRole("alertdialog")
      .getByRole("button", { name: "Turn emergency switch on" })
      .click();
    await expect(page.getByText("Emergency switch turned on.")).toBeVisible();
    await expect(page.getByText("Enabled", { exact: true })).toBeVisible();

    // 6. Next month's platform budget, then the candidate budget and back to the
    //    environment value (later tests rely on the environment default).
    const next = (await overview(page)).limits.platform_monthly.months.find((m) => !m.current);
    expect(next).toBeDefined();
    const nextLabel = new Date(`${next?.month ?? ""}-01T00:00:00Z`).toLocaleDateString("en-GB", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
    await page.getByLabel(`Platform budget for ${nextLabel} (tokens)`).fill("10000000");
    await page.getByRole("button", { name: `Save budget for ${nextLabel}` }).click();
    await expect(page.getByText(`Platform budget for ${nextLabel} saved.`)).toBeVisible();
    await expect(page.getByRole("table", { name: "Platform budget by month" })).toContainText(
      "10,000,000",
    );
    await page.getByLabel("Candidate monthly budget (tokens)").fill("150000");
    await page.getByRole("button", { name: "Save candidate budget" }).click();
    await expect(page.getByText("Candidate budget saved.")).toBeVisible();
    await expect(page.getByText("150,000 tokens", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /Use the environment value/ }).click();
    await expect(page.getByText("Candidate budget now uses the environment value.")).toBeVisible();
    await expect(page.getByRole("list", { name: "Recent changes" })).toContainText(
      "Candidate budget: 150,000 tokens → environment value",
    );
    await expectAccessible(page, testInfo, "admin-ai-controls");

    // 7. Removing the grant takes effect in the open session.
    manage("revoke_platform_permission", "--email", admin, "--permission", "manage_ai");
    await page.reload();
    await expect(page.getByText("AI management permission required")).toBeVisible();
  } finally {
    // Leave the shared backend as CI configured it, whatever happened above.
    manage("ai_gateway", "enable", "--reason", "CI full-stack tests");
    await candidateContext.close();
    await page.context().close();
  }
});
