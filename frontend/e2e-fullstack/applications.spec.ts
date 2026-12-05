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
 * Package 5B (docs/package-5b/ACCEPTANCE_TESTS.md): a candidate sees how a verified
 * employer's job compares with their saved profile, reviews exactly what will be
 * shared, applies, edits their profile (the stored application does not change),
 * cannot apply twice, and withdraws. Employer setup uses the 5A API; the candidate
 * flow runs through the UI. The employer also edits the job while the review is open,
 * which must refuse the submission until the candidate confirms again. Synthetic
 * organization and accounts only.
 */

async function privilegedPage(browser: Browser, email: string, landing: RegExp): Promise<Page> {
  const context = await browser.newContext();
  const page = await context.newPage();
  await setPasswordFromLink(page, await linkFromMail(email, "/password-reset/confirm"));
  await signIn(page, email, PASSWORD);
  await expect(page).toHaveURL(/\/mfa$/);
  await enrollMfa(page);
  await expect(page).toHaveURL(landing);
  return page;
}

function inDays(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString();
}

async function call(page: Page, method: string, path: string, body?: unknown) {
  const response = await apiFromPage(page, method, path, body);
  expect(response.status, `${method} ${path}: ${JSON.stringify(response.body)}`).toBeLessThan(300);
  return response.body as Record<string, unknown>;
}

test("compare, review, apply, snapshot unchanged after a profile edit, withdraw", async ({
  browser,
}, testInfo) => {
  const stamp = String(Date.now());
  const orgName = `E2E Applications ${stamp}`;
  const title = `Synthetic Reporting Analyst ${stamp}`;

  // Employer setup: a verified organization publishes one job (5A rules).
  const admin = uniqueEmail("p5b-admin");
  manage("provision_platform_admin", "--email", admin, "--name", "Ari Admin");
  manage("grant_platform_permission", "--email", admin, "--permission", "verify_employers");
  const adminPage = await privilegedPage(browser, admin, /\/admin$/);
  const owner = uniqueEmail("p5b-owner");
  manage(
    "provision_organization",
    "--name",
    orgName,
    "--slug",
    `p5b-${stamp}`,
    "--owner-email",
    owner,
    "--owner-name",
    "Olive Owner",
  );
  const ownerPage = await privilegedPage(browser, owner, /\/employer$/);
  const orgs = (await call(adminPage, "GET", "/admin/organizations")) as unknown as {
    organizations: { id: string; name: string }[];
  };
  const org = orgs.organizations.find((o) => o.name === orgName);
  expect(org).toBeDefined();
  await call(adminPage, "POST", `/admin/organizations/${org?.id ?? ""}/verification`, {
    action: "verify",
  });
  const draft = await call(ownerPage, "POST", "/organization/jobs", {
    title,
    description: "A synthetic role used by the full-stack test. It is not a real job opening.",
    employment_type: "full_time",
    workplace_type: "hybrid",
    location_city: "Dubai",
    location_country: "AE",
    salary_min: "10000",
    salary_max: "15000",
    salary_currency: "AED",
    salary_period: "monthly",
    expires_at: inDays(30),
  });
  const jobId = String(draft.id);
  await call(ownerPage, "POST", `/organization/jobs/${jobId}/publish`, {
    revision: draft.revision,
  });

  // Candidate with saved preferences and one skill.
  const candidateContext = await browser.newContext();
  const page = await candidateContext.newPage();
  const candidateEmail = await verifiedCandidate(page, "Casey Candidate", "p5b-candidate");
  const profile = await call(page, "GET", "/me/profile");
  await call(page, "PATCH", "/me/profile", {
    revision: profile.revision,
    headline: "Synthetic headline for review",
    work_arrangements: ["hybrid"],
    salary_min: "20000",
    salary_currency: "AED",
    salary_period: "monthly",
  });
  await call(page, "POST", "/me/profile/skills", { name: "SQL", proficiency: "advanced" });

  // 1. Comparison on the list and the detail: facts, missing information, no score.
  await page.goto("/career/opportunities");
  const card = page.getByRole("listitem").filter({ hasText: title });
  await expect(card.getByRole("link", { name: title })).toBeVisible();
  await expect(card.getByText("Fits your preference")).toBeVisible();
  await expect(card.getByText("Below your expectation")).toBeVisible();
  await expectAccessible(page, testInfo, "career-opportunities-compared");
  await card.getByRole("link", { name: title }).click();
  const aspects = page.getByRole("list", { name: "Comparison with your profile" });
  await expect(aspects.getByText("Preferred work arrangements")).toBeVisible();
  await expect(aspects.getByText("Minimum salary expectation")).toBeVisible();
  await expect(aspects.getByText("Not stated by the employer")).toBeVisible();
  await expect(
    page.getByText("Add desired roles or a target role to compare job titles."),
  ).toBeVisible();
  await expect(page.locator("main")).not.toContainText(/%|probability|likelihood/i);
  await expectAccessible(page, testInfo, "career-opportunity-compared");

  // 2. Review exactly what will be shared, then apply.
  await page.getByRole("link", { name: "Review and apply" }).click();
  await expect(page).toHaveURL(new RegExp(`/career/opportunities/${jobId}/apply$`));
  await expect(page.getByRole("heading", { name: "What will be shared" })).toBeVisible();
  await expect(page.getByText(candidateEmail)).toBeVisible();
  await expect(page.getByText("Synthetic headline for review", { exact: true })).toBeVisible();
  await expect(page.getByText("SQL", { exact: true })).toBeVisible();
  await expect(page.getByText("20000")).toHaveCount(0);
  const submit = page.getByRole("button", { name: "Submit application" });
  await expect(submit).toBeDisabled();
  await expectAccessible(page, testInfo, "career-apply-review");
  await page.getByLabel(/Cover note/).fill("A synthetic cover note.");
  const confirm = page.getByRole("checkbox", { name: /I have reviewed the information above/ });
  await confirm.check();

  // The employer edits the job while the review is open: the submission is refused,
  // the review reloads, the cover note is kept and the confirmation is cleared.
  const jobNow = (await call(ownerPage, "GET", `/organization/jobs/${jobId}`)) as {
    revision: number;
  };
  await call(ownerPage, "PATCH", `/organization/jobs/${jobId}`, {
    revision: jobNow.revision,
    description: "Edited after the candidate opened the review. Synthetic, not a real job.",
  });
  await submit.click();
  await expect(page.getByText(/The employer changed this job after this review/)).toBeVisible();
  await expect(page.getByLabel(/Cover note/)).toHaveValue("A synthetic cover note.");
  await expect(confirm).not.toBeChecked();
  await expect(submit).toBeDisabled();
  const none = await apiFromPage(page, "GET", "/me/applications");
  expect(none.body).toEqual({ applications: [] });
  await confirm.check();
  await submit.click();
  await expect(page).toHaveURL(/\/career\/applications\/[0-9a-f-]{36}\?submitted=1$/);
  const applicationId = new URL(page.url()).pathname.split("/").at(-1) ?? "";
  await expect(page.getByText("Your application was submitted.")).toBeVisible();
  await expect(page.getByText("A synthetic cover note.")).toBeVisible();
  await expectAccessible(page, testInfo, "career-application");

  // 3. A profile edit does not change what was shared.
  const current = await call(page, "GET", "/me/profile");
  await call(page, "PATCH", "/me/profile", {
    revision: current.revision,
    headline: "Changed after applying",
  });
  await page.goto(`/career/applications/${applicationId}`);
  await expect(page.getByText("Synthetic headline for review", { exact: true })).toBeVisible();
  await expect(page.getByText("Changed after applying")).toHaveCount(0);

  // 4. No second application, through the UI or the API.
  await page.goto(`/career/opportunities/${jobId}`);
  await expect(page.getByText("You have applied to this job")).toBeVisible();
  await expect(page.getByRole("link", { name: "Review and apply" })).toHaveCount(0);
  const preview = await call(page, "GET", `/jobs/${jobId}/application-preview`);
  const duplicate = await apiFromPage(page, "POST", `/jobs/${jobId}/applications`, {
    profile_revision: preview.profile_revision,
    job_revision: preview.job_revision,
    confirm: true,
  });
  expect(duplicate.status).toBe(409);
  expect(duplicate.body).toMatchObject({ error: { code: "already_applied" } });

  // 5. Employers cannot read candidate applications (their pipeline is Package 5C).
  const refused = await apiFromPage(ownerPage, "GET", `/me/applications/${applicationId}`);
  expect(refused.status).toBe(403);

  // 6. The list, then withdraw after confirmation.
  await page.goto("/career/applications");
  const row = page.getByRole("listitem").filter({ hasText: title });
  await expect(row.getByText("Submitted", { exact: true })).toBeVisible();
  await expectAccessible(page, testInfo, "career-applications");
  await row.getByRole("link", { name: title }).click();
  await page.getByRole("button", { name: "Withdraw application" }).click();
  await page
    .getByRole("alertdialog", { name: "Withdraw this application?" })
    .getByRole("button", { name: "Withdraw" })
    .click();
  await expect(page.getByText("Your application was withdrawn.")).toBeVisible();
  await expect(page.getByText("Withdrawn", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Withdraw application" })).toHaveCount(0);

  await candidateContext.close();
  await ownerPage.context().close();
  await adminPage.context().close();
});
