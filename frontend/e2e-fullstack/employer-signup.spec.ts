import { expect, test } from "@playwright/test";
import {
  apiFromPage,
  enrollMfa,
  expectAccessible,
  linkFromMail,
  manage,
  PASSWORD,
  resetSignInLimit,
  setPasswordFromLink,
  signIn,
  uniqueEmail,
} from "./support";

/**
 * Employer self-signup (LP-6, docs/launch/EMPLOYER_SIGNUP.md): a visitor registers an
 * organization, activates it from the emailed link, sets up MFA, drafts a job that
 * cannot be published yet, sends a verification request; an administrator with the
 * verification permission approves it; the owner then publishes. Development and CI
 * run with PUBLIC_EMPLOYER_REGISTRATION_ENABLED on by default. Synthetic data only.
 */
function jobFields(title: string) {
  const expires = new Date();
  expires.setUTCDate(expires.getUTCDate() + 30);
  return {
    title,
    description: "A synthetic role used by the full-stack test. It is not a real job opening.",
    employment_type: "full_time",
    workplace_type: "hybrid",
    location_city: "Dubai",
    location_country: "AE",
    expires_at: expires.toISOString(),
  };
}

test("signup, activation and MFA, draft, verification request, admin approval, publish", async ({
  browser,
}, testInfo) => {
  const stamp = String(Date.now());
  const orgName = `Signup Co ${stamp} (synthetic)`;
  const owner = uniqueEmail("es-owner");

  // 1. A visitor registers. Nothing is created until the link is used.
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("/employer/register");
  await expect(page.getByRole("heading", { name: "Register your organization" })).toBeVisible();
  await expectAccessible(page, testInfo, "employer-register");
  await page.getByLabel(/Your full name/).fill("Sam Signup");
  await page.getByLabel(/Work email/).fill(owner);
  await page.getByLabel(/Organization name/).fill(orgName);
  await page.getByRole("button", { name: "Register organization" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();

  // 2. A retry for the same address supersedes the first link.
  const first = await linkFromMail(owner, "/employer/activate");
  await page.goto("/employer/register");
  await page.getByLabel(/Your full name/).fill("Sam Signup");
  await page.getByLabel(/Work email/).fill(owner);
  await page.getByLabel(/Organization name/).fill(orgName);
  await page.getByRole("button", { name: "Register organization" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();
  const second = await linkFromMail(owner, "/employer/activate", 1);
  expect(second).not.toBe(first);

  await page.goto(first);
  await page.getByLabel(/^Choose a password/).fill(PASSWORD);
  await page.getByLabel(/^Confirm password/).fill(PASSWORD);
  await page.getByRole("button", { name: "Activate account" }).click();
  await expect(page.getByText("This link cannot be used")).toBeVisible();

  // 3. Activation, sign-in and mandatory MFA, landing on the verification page.
  // This journey signs in twice (owner and administrator). The suite shares one per-IP
  // sign-in budget, so restore it here rather than spend the later specs' share.
  resetSignInLimit();
  await page.goto(second);
  await expectAccessible(page, testInfo, "employer-activate");
  await page.getByLabel(/^Choose a password/).fill(PASSWORD);
  await page.getByLabel(/^Confirm password/).fill(PASSWORD);
  await page.getByRole("button", { name: "Activate account" }).click();
  await expect(page.getByText(`${orgName} is created and you are its owner.`)).toBeVisible();
  await page.getByRole("link", { name: "Sign in" }).click();
  await page.getByLabel("Email").fill(owner);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/mfa/);
  await enrollMfa(page);
  await expect(page).toHaveURL(/\/employer\/verification$/);

  // 4. Unverified: a draft is allowed, publishing is refused by the backend.
  const draft = await apiFromPage(
    page,
    "POST",
    "/organization/jobs",
    jobFields(`Signup Analyst ${stamp}`),
  );
  expect(draft.status).toBe(201);
  const job = draft.body as { id: string; revision: number };
  const refused = await apiFromPage(page, "POST", `/organization/jobs/${job.id}/publish`, {
    revision: job.revision,
  });
  expect(refused.body).toMatchObject({ error: { code: "organization_unverified" } });

  // 5. The owner sends a verification request.
  await page.reload();
  await expect(page.getByText("Your organization is not verified yet")).toBeVisible();
  await page.getByLabel(/Company website/).fill("https://signup.example.test");
  await page.getByLabel(/Trade licence number/).fill(`TL-${stamp}`);
  await page.getByLabel(/Business contact name/).fill("Sam Signup");
  await page.getByLabel(/Business contact email/).fill("compliance@signup.example.test");
  await page.getByLabel(/Business contact phone/).fill("+971 4 000 0000");
  await page.getByRole("button", { name: "Send verification request" }).click();
  await expect(page.getByRole("heading", { name: "Request waiting for review" })).toBeVisible();
  await expectAccessible(page, testInfo, "employer-verification");

  // 6. An administrator without the permission cannot review; with it, approves.
  const admin = uniqueEmail("es-admin");
  manage("provision_platform_admin", "--email", admin, "--name", "Ari Reviewer");
  const adminContext = await browser.newContext();
  const adminPage = await adminContext.newPage();
  await setPasswordFromLink(adminPage, await linkFromMail(admin, "/password-reset/confirm"));
  await signIn(adminPage, admin, PASSWORD);
  await enrollMfa(adminPage);
  await expect(adminPage).toHaveURL(/\/admin$/);
  const organizationId = (
    (await apiFromPage(page, "GET", "/session/organization")).body as {
      active_organization: { id: string };
    }
  ).active_organization.id;
  const unauthorized = await apiFromPage(
    adminPage,
    "POST",
    `/admin/organizations/${organizationId}/verification`,
    { action: "verify" },
  );
  expect(unauthorized.status).toBe(403);
  manage("grant_platform_permission", "--email", admin, "--permission", "verify_employers");
  await adminPage.goto("/admin/organizations");
  const queue = adminPage.getByRole("list", { name: "Requests awaiting review" });
  await expect(queue.getByText(`TL-${stamp}`)).toBeVisible();
  await expectAccessible(adminPage, testInfo, "admin-verification-requests");
  await queue.getByRole("button", { name: `Approve and verify ${orgName}` }).click();
  await adminPage
    .getByRole("alertdialog", { name: `Verify ${orgName}?` })
    .getByRole("button", { name: "Verify organization" })
    .click();
  await expect(adminPage.getByText(`${orgName} is verified and can publish jobs.`)).toBeVisible();

  // 7. The owner publishes.
  await page.reload();
  await expect(page.getByText("Your organization is verified")).toBeVisible();
  const published = await apiFromPage(page, "POST", `/organization/jobs/${job.id}/publish`, {
    revision: job.revision,
  });
  expect(published.status).toBe(200);
  expect(published.body).toMatchObject({ visible: true });
});
