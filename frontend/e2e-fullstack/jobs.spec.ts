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
 * Package 5A (docs/package-5a/ACCEPTANCE_TESTS.md), with the Package 6A verification
 * permission granted by the operator command: an unverified employer drafts but
 * cannot publish; a platform admin verifies it; the owner publishes; a candidate sees
 * the job; the owner closes it; the candidate's direct link shows it is not available.
 * Synthetic organization and accounts only.
 */

async function privilegedPage(browser: Browser, email: string, landing: RegExp): Promise<Page> {
  const context = await browser.newContext();
  const page = await context.newPage();
  // Wait for each invitation before the next is provisioned (see IMP-087).
  await setPasswordFromLink(page, await linkFromMail(email, "/password-reset/confirm"));
  await signIn(page, email, PASSWORD);
  await expect(page).toHaveURL(/\/mfa$/);
  await enrollMfa(page);
  await expect(page).toHaveURL(landing);
  return page;
}

function dateInDays(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

test("draft, verify, publish, visible to candidates, close, no longer visible", async ({
  browser,
}, testInfo) => {
  const stamp = String(Date.now());
  const orgName = `E2E Jobs ${stamp}`;
  const title = `Synthetic Analyst ${stamp}`;
  const internalReference = `REQ-PRIVATE-${stamp}`;

  const admin = uniqueEmail("p5-admin");
  manage("provision_platform_admin", "--email", admin, "--name", "Ari Admin");
  const adminPage = await privilegedPage(browser, admin, /\/admin$/);

  const owner = uniqueEmail("p5-owner");
  manage(
    "provision_organization",
    "--name",
    orgName,
    "--slug",
    `p5-${stamp}`,
    "--owner-email",
    owner,
    "--owner-name",
    "Olive Owner",
  );
  const ownerPage = await privilegedPage(browser, owner, /\/employer$/);

  // 1. Unverified: the owner drafts a complete job but cannot publish it.
  await ownerPage.goto("/employer/jobs");
  await expect(ownerPage.getByText("Your organization is not verified yet")).toBeVisible();
  await expectAccessible(ownerPage, testInfo, "employer-jobs");
  await ownerPage.getByLabel(/Job title/).fill(title);
  await ownerPage.getByRole("button", { name: "Create draft" }).click();
  await expect(ownerPage).toHaveURL(/\/employer\/jobs\/[0-9a-f-]{36}$/);
  const jobId = ownerPage.url().split("/").at(-1) ?? "";

  await ownerPage
    .getByLabel(/^Description/)
    .fill("A synthetic role used by the full-stack test. It is not a real job opening.");
  await ownerPage.getByLabel(/Employment type/).selectOption("full_time");
  await ownerPage.getByLabel(/Workplace type/).selectOption("hybrid");
  await ownerPage.getByLabel(/^City/).fill("Dubai");
  await ownerPage.getByLabel(/^Country/).selectOption("AE");
  await ownerPage.getByLabel(/Closing date/).fill(dateInDays(30));
  await ownerPage.getByLabel(/Internal reference/).fill(internalReference);
  await ownerPage.getByRole("button", { name: "Save draft" }).click();
  await expect(ownerPage.getByText("Changes saved.")).toBeVisible();
  await expect(ownerPage.getByRole("button", { name: "Publish" })).toBeDisabled();
  await expectAccessible(ownerPage, testInfo, "employer-job-draft");

  const job = (await apiFromPage(ownerPage, "GET", `/organization/jobs/${jobId}`)).body as {
    revision: number;
  };
  const refused = await apiFromPage(ownerPage, "POST", `/organization/jobs/${jobId}/publish`, {
    revision: job.revision,
  });
  expect(refused.status).toBe(403);
  expect(refused.body).toMatchObject({ error: { code: "organization_unverified" } });

  // 2. A platform admin without the verification permission sees no controls (6A);
  //    an operator grants it, and the admin, still in the same session, verifies.
  await adminPage.goto("/admin/organizations");
  await expect(adminPage.getByText("View only")).toBeVisible();
  await expect(adminPage.getByRole("button", { name: `Verify ${orgName}` })).toHaveCount(0);
  manage("grant_platform_permission", "--email", admin, "--permission", "verify_employers");
  await adminPage.reload();
  await adminPage.getByRole("button", { name: `Verify ${orgName}` }).click();
  await adminPage
    .getByRole("alertdialog", { name: `Verify ${orgName}?` })
    .getByRole("button", { name: "Verify organization" })
    .click();
  await expect(adminPage.getByText(`${orgName} is verified and can publish jobs.`)).toBeVisible();
  await expectAccessible(adminPage, testInfo, "admin-organizations");

  // 3. The owner publishes.
  await ownerPage.reload();
  await expect(ownerPage.getByText("Your organization is verified")).toBeVisible();
  await ownerPage.getByRole("button", { name: "Publish" }).click();
  await ownerPage
    .getByRole("alertdialog", { name: "Publish this job?" })
    .getByRole("button", { name: "Publish" })
    .click();
  await expect(ownerPage.getByText("Job published.")).toBeVisible();
  await expect(ownerPage.getByText(/Visible to candidates until/)).toBeVisible();

  // 4. A candidate sees it, without private employer fields.
  const candidateContext = await browser.newContext();
  const candidatePage = await candidateContext.newPage();
  await verifiedCandidate(candidatePage, "Casey Candidate", "p5-candidate");
  await candidatePage.goto("/career/opportunities");
  await expect(candidatePage.getByRole("link", { name: title })).toBeVisible();
  await expectAccessible(candidatePage, testInfo, "career-opportunities");
  await candidatePage.getByRole("link", { name: title }).click();
  await expect(candidatePage.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await expect(candidatePage.getByText(orgName, { exact: true })).toBeVisible();
  await expect(candidatePage.getByText(internalReference)).toHaveCount(0);
  await expectAccessible(candidatePage, testInfo, "career-opportunity");
  const detail = await apiFromPage(candidatePage, "GET", `/jobs/${jobId}`);
  expect(JSON.stringify(detail.body)).not.toContain(internalReference);

  // 5. The owner closes it.
  await ownerPage.getByRole("button", { name: "Close job" }).click();
  await ownerPage
    .getByRole("alertdialog", { name: "Close this job?" })
    .getByRole("button", { name: "Close job" })
    .click();
  await expect(ownerPage.getByText("Job closed.")).toBeVisible();

  // 6. The candidate's direct link no longer shows it; the list no longer has it.
  await candidatePage.reload();
  await expect(
    candidatePage.getByRole("heading", { name: "This job is not available" }),
  ).toBeVisible();
  await expect(candidatePage.getByText("A synthetic role used by")).toHaveCount(0);
  await candidatePage.goto("/career/opportunities");
  await expect(
    candidatePage.getByRole("heading", { level: 1, name: "Opportunities" }),
  ).toBeVisible();
  await expect(candidatePage.getByRole("link", { name: title })).toHaveCount(0);
  const gone = await apiFromPage(candidatePage, "GET", `/jobs/${jobId}`);
  expect(gone.status).toBe(404);

  await candidateContext.close();
  await ownerPage.context().close();
  await adminPage.context().close();
});
