import { expect, test } from "@playwright/test";
import {
  apiFromPage,
  enrollMfa,
  linkFromMail,
  manage,
  PASSWORD,
  setPasswordFromLink,
  signIn,
  totp,
  uniqueEmail,
} from "./support";

test("an employer owner cannot enter the employer area until MFA succeeds", async ({
  page,
  browser,
}) => {
  const owner = uniqueEmail("owner");
  const recruiter = uniqueEmail("recruiter");
  const slug = `org-${String(Date.now())}`;
  manage(
    "provision_organization",
    "--name",
    "E2E Org",
    "--slug",
    slug,
    "--owner-email",
    owner,
    "--owner-name",
    "Olive Owner",
  );
  manage(
    "provision_member",
    "--organization",
    slug,
    "--email",
    recruiter,
    "--name",
    "Reese Recruiter",
    "--role",
    "recruiter",
  );

  // Owner accepts the invitation and signs in.
  await setPasswordFromLink(page, await linkFromMail(owner, "/password-reset/confirm"));
  await signIn(page, owner, PASSWORD, "/employer/pipeline");
  await expect(page).toHaveURL(/\/mfa\?next=%2Femployer%2Fpipeline/);

  // Before MFA: route boundary and API both refuse.
  await page.goto("/employer");
  await expect(page).toHaveURL(/\/mfa\?next=%2Femployer/);
  const beforeMfa = await apiFromPage(page, "GET", "/organization/members");
  expect(beforeMfa.status).toBe(403);
  expect(beforeMfa.body).toMatchObject({ error: { code: "mfa_required" } });

  // Enroll, then the employer area opens with the organization selected.
  await enrollMfa(page);
  await expect(page).toHaveURL(/\/employer$/);
  await expect(page.locator('[data-experience="employer"]')).toBeVisible();
  const members = await apiFromPage(page, "GET", "/organization/members");
  expect(members.status).toBe(200);

  // Owner is not a platform admin.
  await page.goto("/admin");
  await expect(
    page.getByRole("heading", { level: 1, name: "You do not have access to this area" }),
  ).toBeVisible();

  // The recruiter signs in, enrolls and reaches the employer area.
  const recruiterContext = await browser.newContext();
  const recruiterPage = await recruiterContext.newPage();
  await setPasswordFromLink(
    recruiterPage,
    await linkFromMail(recruiter, "/password-reset/confirm"),
  );
  await signIn(recruiterPage, recruiter);
  await expect(recruiterPage).toHaveURL(/\/mfa$/);
  await enrollMfa(recruiterPage);
  await expect(recruiterPage).toHaveURL(/\/employer$/);

  // The owner suspends the recruiter: access is lost on the next request.
  const list = members.body as { members: { id: string; user: { email: string } }[] };
  const recruiterMembership = list.members.find((member) => member.user.email === recruiter);
  expect(recruiterMembership).toBeDefined();
  const suspended = await apiFromPage(
    page,
    "PATCH",
    `/organization/members/${recruiterMembership?.id ?? ""}`,
    {
      status: "suspended",
    },
  );
  expect(suspended.status).toBe(200);
  await recruiterPage.goto("/employer/pipeline");
  await expect(
    recruiterPage.getByRole("heading", { level: 1, name: "You do not have access to this area" }),
  ).toBeVisible();
  const afterSuspension = await apiFromPage(recruiterPage, "GET", "/organization/members");
  expect(afterSuspension.status).toBe(403);
  await recruiterContext.close();

  // A new sign-in needs MFA again; the authenticator code verifies it.
  const again = await browser.newContext();
  const againPage = await again.newPage();
  await signIn(againPage, owner);
  await expect(againPage).toHaveURL(/\/mfa$/);
  await again.close();
});

test("a platform administrator needs the explicit role and MFA", async ({ page }) => {
  const admin = uniqueEmail("admin");
  manage("provision_platform_admin", "--email", admin, "--name", "Ari Admin");
  await setPasswordFromLink(page, await linkFromMail(admin, "/password-reset/confirm"));
  await signIn(page, admin, PASSWORD, "/admin/security");
  await expect(page).toHaveURL(/\/mfa\?next=%2Fadmin%2Fsecurity/);
  const blocked = await apiFromPage(page, "GET", "/admin/organizations");
  expect(blocked.body).toMatchObject({ error: { code: "mfa_required" } });

  const secret = await enrollMfa(page);
  expect(totp(secret)).toMatch(/^\d{6}$/);
  await expect(page).toHaveURL(/\/admin\/security$/);
  await expect(page.locator('[data-experience="admin"]')).toBeVisible();
  const organizations = await apiFromPage(page, "GET", "/admin/organizations");
  expect(organizations.status).toBe(200);

  // Platform role grants no employer access.
  await page.goto("/employer");
  await expect(
    page.getByRole("heading", { level: 1, name: "You do not have access to this area" }),
  ).toBeVisible();
});
