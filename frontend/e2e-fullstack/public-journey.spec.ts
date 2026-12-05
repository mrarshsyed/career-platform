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
} from "./support";

/**
 * Launch preparation (docs/launch/PUBLIC_JOURNEYS.md): an anonymous visitor browses
 * visible jobs, opens one, creates an account from it, verifies the email, signs in and
 * lands back on the same job, now with the comparison and the apply step. Draft jobs
 * stay invisible to visitors. Synthetic organization and accounts only.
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

async function call(page: Page, method: string, path: string, body?: unknown) {
  const response = await apiFromPage(page, method, path, body);
  expect(response.status, `${method} ${path}: ${JSON.stringify(response.body)}`).toBeLessThan(300);
  return response.body as Record<string, unknown>;
}

function inDays(days: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString();
}

test("visitor browses jobs, registers from a job and returns to it after verification", async ({
  browser,
  page,
}, testInfo) => {
  const stamp = String(Date.now());
  const orgName = `E2E Public ${stamp}`;
  const title = `Synthetic Public Analyst ${stamp}`;

  const admin = uniqueEmail("pj-admin");
  manage("provision_platform_admin", "--email", admin, "--name", "Ari Admin");
  manage("grant_platform_permission", "--email", admin, "--permission", "verify_employers");
  const adminPage = await privilegedPage(browser, admin, /\/admin$/);
  const owner = uniqueEmail("pj-owner");
  manage(
    "provision_organization",
    "--name",
    orgName,
    "--slug",
    `pj-${stamp}`,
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
  await call(adminPage, "POST", `/admin/organizations/${org?.id ?? ""}/verification`, {
    action: "verify",
  });
  const fields = {
    description: "A synthetic role used by the full-stack test. It is not a real job opening.",
    employment_type: "full_time",
    workplace_type: "hybrid",
    location_city: "Dubai",
    location_country: "AE",
    expires_at: inDays(30),
  };
  const draft = await call(ownerPage, "POST", "/organization/jobs", { title, ...fields });
  const jobId = String(draft.id);
  await call(ownerPage, "POST", `/organization/jobs/${jobId}/publish`, {
    revision: draft.revision,
  });
  const unpublished = await call(ownerPage, "POST", "/organization/jobs", {
    title: `Synthetic Draft ${stamp}`,
    ...fields,
  });

  // Anonymous: the list and the job, without any comparison.
  await page.goto("/jobs");
  await expect(page.getByRole("heading", { level: 1, name: "Jobs" })).toBeVisible();
  await expect(page.getByRole("link", { name: title, exact: true })).toBeVisible();
  await expect(page.getByText(`Synthetic Draft ${stamp}`)).toHaveCount(0);
  await expectAccessible(page, testInfo, "public-jobs");
  await page.getByRole("link", { name: title, exact: true }).click();
  await expect(page).toHaveURL(`/jobs/${jobId}`);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await expect(page.getByText("Compared with your profile")).toHaveCount(0);
  await expectAccessible(page, testInfo, "public-job");

  // A draft is not reachable by direct link either.
  await page.goto(`/jobs/${String(unpublished.id)}`);
  await expect(page.getByRole("heading", { name: "This job is not available" })).toBeVisible();

  // Register from the job, verify, sign in: back on the same job.
  await page.goto(`/jobs/${jobId}`);
  await page.getByRole("link", { name: "Create an account" }).click();
  await expect(page).toHaveURL(`/register?job=${jobId}`);
  const email = uniqueEmail("pj-visitor");
  await page.getByLabel("Full name").fill("Vic Visitor");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText(/return to the job you were viewing/)).toBeVisible();
  await page.goto(await linkFromMail(email, "/verify-email"));
  await page.getByLabel(/^Choose a password/).fill(PASSWORD);
  await page.getByLabel(/^Confirm password/).fill(PASSWORD);
  await page.getByRole("button", { name: "Verify email and set password" }).click();
  await page.getByRole("link", { name: "Sign in and continue to the job" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(`/career/opportunities/${jobId}`);
  await expect(page.getByRole("heading", { name: "Compared with your profile" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Review and apply" })).toBeVisible();

  // Signed in, the public URL leads to the candidate page.
  await page.goto(`/jobs/${jobId}`);
  await expect(page).toHaveURL(`/career/opportunities/${jobId}`);
});
