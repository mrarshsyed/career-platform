import { expect, test } from "@playwright/test";
import { expectAccessible, linkFromMail, manage, PASSWORD, uniqueEmail } from "./support";

/**
 * Launch preparation (docs/launch/PUBLIC_JOURNEYS.md): an anonymous visitor browses
 * visible jobs, opens one, creates an account from it, verifies the email, signs in and
 * lands back on the same job, now with the comparison and the apply step. Draft jobs
 * stay invisible to visitors. Synthetic organization and accounts only.
 */

test("visitor browses jobs, registers from a job and returns to it after verification", async ({
  page,
}, testInfo) => {
  const stamp = String(Date.now());
  const orgName = `E2E Public ${stamp}`;
  const title = `Synthetic Public Analyst ${stamp}`;

  // The organization, its verification and both jobs are created on the backend. The
  // employer and admin screens are covered by the jobs and job-moderation specs; signing
  // in here as well would push the suite past the per-IP sign-in throttle (30/hour) that
  // the specs share. Synthetic records only.
  const created = manage(
    "shell",
    "-c",
    [
      "import json",
      "from datetime import timedelta",
      "from django.utils import timezone",
      "from apps.identity.models import User",
      "from apps.tenancy.models import Organization",
      "from apps.jobs.models import Job",
      "now = timezone.now()",
      `admin = User.objects.create_user(email="${uniqueEmail("pj-admin")}", full_name="Ari Admin", email_verified_at=now)`,
      `org = Organization.objects.create(name="${orgName}", slug="pj-${stamp}", verification_status="verified", verified_at=now, verified_by=admin)`,
      "common = dict(organization=org, description='A synthetic role used by the full-stack test. It is not a real job opening.', " +
        "employment_type='full_time', workplace_type='hybrid', location_city='Dubai', location_country='AE', expires_at=now + timedelta(days=30))",
      `job = Job.objects.create(title="${title}", status="published", published_at=now, **common)`,
      `draft = Job.objects.create(title="Synthetic Draft ${stamp}", **common)`,
      "assert Job.objects.visible().filter(pk=job.pk).exists() and not Job.objects.visible().filter(pk=draft.pk).exists()",
      "print(json.dumps({'job': str(job.pk), 'draft': str(draft.pk)}))",
    ].join("; "),
  );
  const ids = JSON.parse(created.trim().split("\n").pop() ?? "{}") as {
    job: string;
    draft: string;
  };
  const jobId = ids.job;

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
  await page.goto(`/jobs/${ids.draft}`);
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
