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
 * Package 6D (docs/package-6d/ACCEPTANCE_TESTS.md): a moderator with the
 * `moderate_jobs` grant places a hold on a verified employer's published job; the job
 * disappears from the candidate's list and its direct link shows the existing
 * not-available state; the employer sees that it is on hold, without the reason; the
 * moderator lifts the hold and the job is visible again. Synthetic accounts only.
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

/**
 * A verified synthetic candidate created on the backend, then signed in through the UI.
 * Registration itself is covered by other specs; registering here as well would push
 * the suite past the per-IP registration throttle (10/hour) that the specs share.
 */
async function candidatePage(browser: Browser, label: string): Promise<Page> {
  const email = uniqueEmail(label);
  manage(
    "shell",
    "-c",
    [
      "from django.utils import timezone",
      "from apps.identity.models import User",
      `User.objects.create_user(email="${email}", password="${PASSWORD}", ` +
        `full_name="Casey Candidate", is_candidate=True, email_verified_at=timezone.now())`,
    ].join("; "),
  );
  const context = await browser.newContext();
  const page = await context.newPage();
  await signIn(page, email);
  await expect(page).toHaveURL(/\/career$/);
  return page;
}

async function call(page: Page, method: string, path: string, body?: unknown) {
  const response = await apiFromPage(page, method, path, body);
  expect(response.status, `${method} ${path}: ${JSON.stringify(response.body)}`).toBeLessThan(300);
  return response.body as Record<string, unknown>;
}

test("job moderation: hold hides the job, lift makes it visible again", async ({
  browser,
}, testInfo) => {
  const stamp = String(Date.now());
  const orgName = `E2E Moderation ${stamp}`;
  const title = `Synthetic Moderated Analyst ${stamp}`;
  const reason = `Synthetic moderation reason ${stamp}`;

  // Setup: a verified organization publishes one job; the admin moderates jobs.
  const admin = uniqueEmail("p6d-admin");
  manage("provision_platform_admin", "--email", admin, "--name", "Mo Moderator");
  manage("grant_platform_permission", "--email", admin, "--permission", "verify_employers");
  manage("grant_platform_permission", "--email", admin, "--permission", "moderate_jobs");
  const adminPage = await privilegedPage(browser, admin, /\/admin$/);
  const owner = uniqueEmail("p6d-owner");
  manage(
    "provision_organization",
    "--name",
    orgName,
    "--slug",
    `p6d-${stamp}`,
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
    expires_at: inDays(30),
  });
  const jobId = String(draft.id);
  await call(ownerPage, "POST", `/organization/jobs/${jobId}/publish`, {
    revision: draft.revision,
  });

  const candidate = await candidatePage(browser, "p6d-candidate");
  await candidate.goto("/career/opportunities");
  await expect(candidate.getByRole("link", { name: title })).toBeVisible();

  // 1. Hold: find the job, give a reason, confirm.
  await adminPage.goto("/admin/jobs");
  await expect(adminPage.getByRole("heading", { level: 1, name: "Jobs" })).toBeVisible();
  await adminPage.getByLabel("Job title or organization").fill(stamp);
  await adminPage.getByRole("button", { name: "Search" }).click();
  const table = adminPage.getByRole("table", { name: "Jobs for moderation" });
  await expect(
    table.getByRole("row").filter({ hasText: title }).getByText("Visible"),
  ).toBeVisible();
  await expectAccessible(adminPage, testInfo, "admin-jobs");
  await table.getByRole("button", { name: title }).click();
  await adminPage.getByLabel(/Reason for the hold/).fill(reason);
  await adminPage.getByRole("button", { name: "Place hold" }).click();
  await adminPage
    .getByRole("alertdialog", { name: "Place this job on hold?" })
    .getByRole("button", { name: "Place hold" })
    .click();
  await expect(
    adminPage.getByText("Hold placed. The job is hidden from candidates."),
  ).toBeVisible();
  await expect(adminPage.getByRole("heading", { name: "Active hold" })).toBeVisible();
  await expectAccessible(adminPage, testInfo, "admin-job-held");

  // 2. Hidden: gone from the candidate's list; the direct link shows the existing 404 state.
  await candidate.goto("/career/opportunities");
  await expect(candidate.getByRole("heading", { level: 1, name: "Opportunities" })).toBeVisible();
  await expect(candidate.getByRole("link", { name: title })).toHaveCount(0);
  await candidate.goto(`/career/opportunities/${jobId}`);
  await expect(candidate.getByRole("heading", { name: "This job is not available" })).toBeVisible();
  const hidden = await apiFromPage(candidate, "GET", `/jobs/${jobId}`);
  expect(hidden.status).toBe(404);
  expect(JSON.stringify(hidden.body)).not.toContain(reason);

  // The employer sees the hold, not the reason.
  await ownerPage.goto(`/employer/jobs/${jobId}`);
  await expect(
    ownerPage.getByText("On hold by platform moderation", { exact: true }),
  ).toBeVisible();
  await expect(ownerPage.getByText(reason)).toHaveCount(0);

  // 3. Lift, with confirmation.
  await adminPage.getByRole("button", { name: "Lift hold" }).click();
  await adminPage
    .getByRole("alertdialog", { name: "Lift the moderation hold?" })
    .getByRole("button", { name: "Lift hold" })
    .click();
  await expect(
    adminPage.getByText("Hold lifted. The job is visible to candidates again."),
  ).toBeVisible();

  // 4. Visible again.
  await candidate.goto("/career/opportunities");
  await expect(candidate.getByRole("link", { name: title })).toBeVisible();
  await candidate.getByRole("link", { name: title }).click();
  await expect(candidate.getByRole("heading", { level: 1, name: title })).toBeVisible();

  await candidate.context().close();
  await ownerPage.context().close();
  await adminPage.context().close();
});
