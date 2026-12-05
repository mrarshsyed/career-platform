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
 * Package 5C (docs/package-5c/ACCEPTANCE_TESTS.md): a candidate applies, the
 * organization owner opens the job's applicants, reads the submitted snapshot, adds an
 * internal note and moves the application to In review; the candidate sees In review
 * (and never the note). Package 6A: the admin then revokes the organization's
 * verification; the owner's applicant screens show the paused state and the API refuses
 * every applicant route, while the candidate still reads and withdraws the application.
 * After reverification the owner sees Withdrawn with no status actions, and a late
 * status change is refused. Employer setup uses the 5A API; the
 * review and the candidate steps run through the UI. Synthetic data only.
 */

const NOTE = "Internal synthetic note: strong SQL. E2E-PRIVATE-NOTE";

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

test("apply, employer reviews and updates status, candidate sees it and withdraws", async ({
  browser,
}, testInfo) => {
  const stamp = String(Date.now());
  const orgName = `E2E Pipeline ${stamp}`;
  const title = `Synthetic Pipeline Analyst ${stamp}`;

  // Employer setup: a verified organization publishes one job (5A rules).
  const admin = uniqueEmail("p5c-admin");
  manage("provision_platform_admin", "--email", admin, "--name", "Ari Admin");
  manage("grant_platform_permission", "--email", admin, "--permission", "verify_employers");
  const adminPage = await privilegedPage(browser, admin, /\/admin$/);
  const owner = uniqueEmail("p5c-owner");
  manage(
    "provision_organization",
    "--name",
    orgName,
    "--slug",
    `p5c-${stamp}`,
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
    description: "A synthetic role used by the full-stack pipeline test. Not a real job opening.",
    employment_type: "full_time",
    workplace_type: "hybrid",
    location_city: "Dubai",
    location_country: "AE",
    expires_at: inDays(30),
  });
  const jobId = String(draft.id);
  await call(ownerPage, "POST", `/organization/jobs/${jobId}/publish`, {
    revision: draft.revision,
  });

  // 1. The candidate applies through the review step.
  const candidateContext = await browser.newContext();
  const page = await candidateContext.newPage();
  const candidateEmail = await verifiedCandidate(page, "Casey Candidate", "p5c-candidate");
  const profile = await call(page, "GET", "/me/profile");
  await call(page, "PATCH", "/me/profile", {
    revision: profile.revision,
    headline: "Synthetic pipeline headline",
  });
  await page.goto(`/career/opportunities/${jobId}/apply`);
  await page.getByLabel(/Cover note/).fill("A synthetic cover note for the pipeline.");
  await page.getByRole("checkbox", { name: /I have reviewed the information above/ }).check();
  await page.getByRole("button", { name: "Submit application" }).click();
  await expect(page).toHaveURL(/\/career\/applications\/[0-9a-f-]{36}\?submitted=1$/);
  const applicationId = new URL(page.url()).pathname.split("/").at(-1) ?? "";

  // 2. The owner opens the job's applicants and the submitted snapshot.
  await ownerPage.goto(`/employer/jobs/${jobId}`);
  await ownerPage.getByRole("link", { name: "Applicants" }).click();
  await expect(ownerPage).toHaveURL(new RegExp(`/employer/jobs/${jobId}/applicants$`));
  const row = ownerPage.getByRole("row", { name: /Casey Candidate/ });
  await expect(row.getByText("Submitted", { exact: true })).toBeVisible();
  await expect(row.getByText("Synthetic pipeline headline")).toBeVisible();
  await expectAccessible(ownerPage, testInfo, "employer-applicants");
  await row.getByRole("link", { name: "Casey Candidate" }).click();
  await expect(ownerPage).toHaveURL(
    new RegExp(`/employer/jobs/${jobId}/applicants/${applicationId}$`),
  );
  await expect(ownerPage.getByRole("heading", { name: "Casey Candidate", level: 1 })).toBeVisible();
  await expect(ownerPage.getByText(candidateEmail)).toBeVisible();
  await expect(ownerPage.getByText("A synthetic cover note for the pipeline.")).toBeVisible();
  await expect(ownerPage.getByRole("button", { name: "Shortlist" })).toHaveCount(0);

  // 3. Internal note, then In review.
  await ownerPage.getByLabel("Add a note").fill(NOTE);
  await ownerPage.getByRole("button", { name: "Add note" }).click();
  await expect(
    ownerPage.getByRole("list", { name: "Internal notes" }).getByText(NOTE),
  ).toBeVisible();
  await ownerPage.getByRole("button", { name: "Start review" }).click();
  await expect(ownerPage.getByText("Status changed to In review.")).toBeVisible();
  await expect(ownerPage.getByRole("button", { name: "Shortlist" })).toBeVisible();
  await expectAccessible(ownerPage, testInfo, "employer-applicant");

  // 4. Package 6A: verification is revoked; the owner's open session is paused.
  const orgPath = `/admin/organizations/${org?.id ?? ""}/verification`;
  await call(adminPage, "POST", orgPath, { action: "revoke" });
  await ownerPage.reload();
  await expect(ownerPage.getByText("Applicant review is paused", { exact: true })).toBeVisible();
  await expect(ownerPage.getByText(candidateEmail)).toHaveCount(0);
  await expectAccessible(ownerPage, testInfo, "employer-applicant-paused");
  const base = `/organization/jobs/${jobId}/applications`;
  for (const [method, path, body] of [
    ["GET", base, undefined],
    ["GET", `${base}/${applicationId}`, undefined],
    ["POST", `${base}/${applicationId}/status`, { status: "shortlisted", revision: 2 }],
    ["POST", `${base}/${applicationId}/notes`, { body: "Paused note." }],
  ] as const) {
    const refused = await apiFromPage(ownerPage, method, path, body);
    expect(refused.status, `${method} ${path}`).toBe(403);
    expect(refused.body).toMatchObject({ error: { code: "organization_unverified" } });
  }
  await ownerPage.goto(`/employer/jobs/${jobId}`);
  await expect(
    ownerPage.getByText("Applicant review is paused until your organization is verified again."),
  ).toBeVisible();
  await expect(ownerPage.getByRole("link", { name: "Applicants" })).toHaveCount(0);

  // 5. During the pause the candidate sees In review, never the note, and withdraws.
  await page.goto("/career/applications");
  const mine = page.getByRole("listitem").filter({ hasText: title });
  await expect(mine.getByText("In review", { exact: true })).toBeVisible();
  await mine.getByRole("link", { name: title }).click();
  await expect(page.getByText("In review", { exact: true })).toBeVisible();
  await expect(page.locator("main")).not.toContainText("E2E-PRIVATE-NOTE");
  const own = await apiFromPage(page, "GET", `/me/applications/${applicationId}`);
  expect(JSON.stringify(own.body)).not.toContain("E2E-PRIVATE-NOTE");
  expect(own.body).not.toHaveProperty("notes");
  await page.getByRole("button", { name: "Withdraw application" }).click();
  await page
    .getByRole("alertdialog", { name: "Withdraw this application?" })
    .getByRole("button", { name: "Withdraw" })
    .click();
  await expect(page.getByText("Your application was withdrawn.")).toBeVisible();
  await expect(page.getByText("Withdrawn", { exact: true })).toBeVisible();

  // 6. Reverification restores the owner's access: Withdrawn, no status actions, and a
  //    late change is refused.
  await call(adminPage, "POST", orgPath, { action: "verify" });
  await ownerPage.goto(`/employer/jobs/${jobId}/applicants/${applicationId}`);
  await expect(ownerPage.getByText(/The candidate withdrew this application/)).toBeVisible();
  await expect(ownerPage.getByRole("button", { name: "Shortlist" })).toHaveCount(0);
  await expect(ownerPage.getByRole("button", { name: "Reject" })).toHaveCount(0);
  const late = await apiFromPage(
    ownerPage,
    "POST",
    `/organization/jobs/${jobId}/applications/${applicationId}/status`,
    { status: "shortlisted", revision: 3 },
  );
  expect(late.status).toBe(409);
  expect(late.body).toMatchObject({ error: { code: "invalid_transition" } });

  await candidateContext.close();
  await ownerPage.context().close();
  await adminPage.context().close();
});
