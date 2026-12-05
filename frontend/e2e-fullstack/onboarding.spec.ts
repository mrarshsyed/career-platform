import AxeBuilder from "@axe-core/playwright";
import { join } from "node:path";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { apiFromPage, linkFromMail, PASSWORD, signIn, uniqueEmail } from "./support";

/**
 * Package 3 acceptance flows F1-F4 (docs/package-3/ACCEPTANCE_TESTS.md) against the
 * real backend, worker, ClamAV, a local S3 (moto) and the AI test provider. Synthetic
 * accounts and a synthetic CV only.
 */

const SYNTHETIC_CV = join(__dirname, "fixtures", "synthetic-cv.pdf");
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa", "best-practice"];

async function expectAccessible(page: Page, testInfo: TestInfo, name: string) {
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  await testInfo.attach(`axe-${name}.json`, {
    body: JSON.stringify(results.violations, null, 2),
    contentType: "application/json",
  });
  expect(
    results.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target.join(" ")) })),
  ).toEqual([]);
}

/** Registers and verifies a candidate (development allows registration), signed in. */
async function verifiedCandidate(page: Page, fullName: string): Promise<string> {
  const email = uniqueEmail("p3");
  await page.goto("/register");
  await page.getByLabel("Full name").fill(fullName);
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();
  await page.goto(await linkFromMail(email, "/verify-email"));
  await page.getByLabel(/^Choose a password/).fill(PASSWORD);
  await page.getByLabel(/^Confirm password/).fill(PASSWORD);
  await page.getByRole("button", { name: "Verify email and set password" }).click();
  await expect(page.getByText("Email verified")).toBeVisible();
  await signIn(page, email);
  await expect(page).toHaveURL(/\/career$/);
  return email;
}

async function addEntry(page: Page, form: string, values: Record<string, string>) {
  const scope = page.getByRole("form", { name: form });
  for (const [label, value] of Object.entries(values)) {
    await scope.getByLabel(label).fill(value); // required labels end with "*"
  }
  await scope.getByRole("button", { name: /^Add / }).click();
}

async function downloadFirstVersion(page: Page, name: RegExp) {
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name }).click();
  const file = await download;
  const path = await file.path();
  expect(path).toBeTruthy();
  return file.suggestedFilename();
}

test("F4: Career Home shows strength and missing fields before onboarding", async ({
  page,
}, testInfo) => {
  await verifiedCandidate(page, "Sam Example");
  await expect(page.getByRole("heading", { name: "Profile strength" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Set up your career profile" })).toBeVisible();
  await expect(page.getByText("City and country")).toBeVisible();
  await expect(page.getByText("Career stage")).toBeVisible();
  await expect(page.getByRole("link", { name: "Start setting up" })).toBeVisible();
  await expectAccessible(page, testInfo, "career-home");
});

test("F1: manual onboarding resumes on another device, completes and generates a PDF CV", async ({
  page,
  browser,
}, testInfo) => {
  const email = await verifiedCandidate(page, "Ada Example");
  await page.goto("/career/onboarding");
  await page.getByRole("radio", { name: /Enter details yourself/ }).check();
  await page.getByRole("button", { name: "Continue" }).click();

  // Step 1: personal details, saved on the server.
  await expect(page.getByRole("heading", { name: "Personal details" })).toBeVisible();
  await page.getByLabel("Professional headline").fill("Junior Analyst");
  await page.getByLabel("City").fill("Abu Dhabi");
  await page.getByLabel("Country").selectOption("AE");
  // Experienced: a role is required, a qualification is not (DEC-3-4).
  await page.getByLabel("Career stage").selectOption("experienced");
  await expectAccessible(page, testInfo, "onboarding-personal");
  await page.getByRole("button", { name: "Save and continue" }).click();

  // Step 2: one experience entry, then leave.
  await expect(page.getByRole("heading", { name: "Experience" }).first()).toBeVisible();
  await addEntry(page, "Add a role", {
    "Job title": "Analyst Intern",
    Company: "Example Ltd",
    "Start month": "2024-01",
  });
  await expect(page.getByText("Analyst Intern")).toBeVisible();
  await page.getByRole("button", { name: "Save and finish later" }).click();
  await expect(page).toHaveURL(/\/career$/);

  // Another device: resumes at the same step with the saved data.
  const other = await browser.newContext();
  const second = await other.newPage();
  await signIn(second, email);
  await expect(second).toHaveURL(/\/career$/);
  await second.goto("/career/onboarding");
  await expect(second.getByRole("heading", { name: "Experience" }).first()).toBeVisible();
  await expect(second.getByText("Analyst Intern")).toBeVisible();
  await second.getByRole("button", { name: "Back" }).click();
  await expect(second.getByLabel("City")).toHaveValue("Abu Dhabi");
  await second.getByRole("button", { name: "Save and continue" }).click();
  await second.getByRole("button", { name: "Continue", exact: true }).click(); // experience
  await second.getByRole("button", { name: "Continue", exact: true }).click(); // education
  await expect(second.getByRole("heading", { name: "Skills" }).first()).toBeVisible();
  await addEntry(second, "Add a skill", { Skill: "Excel" });
  await expect(second.getByText("Excel")).toBeVisible();
  // Skills, languages, preferences, direction.
  for (const heading of ["Languages and certifications", "Job preferences", "Career direction"]) {
    await second.getByRole("button", { name: /^(Save and continue|Continue)$/ }).click();
    await expect(second.getByRole("heading", { name: heading }).first()).toBeVisible();
  }
  await second.getByRole("button", { name: "Save and continue" }).click();

  // Review: generate a CV from confirmed facts (manual path, no upload), then finish.
  await expect(second.getByRole("heading", { name: "Your CV" })).toBeVisible();
  await second.getByRole("button", { name: "Generate PDF" }).click();
  await expect(second.getByText("Version 1 (PDF) is ready to download.")).toBeVisible();
  expect(await downloadFirstVersion(second, /Download version 1 \(PDF\)/)).toBe("cv-version-1.pdf");
  await expectAccessible(second, testInfo, "onboarding-review");
  await second.getByRole("button", { name: "Finish onboarding" }).click();
  await expect(second.getByText("Onboarding complete")).toBeVisible();
  const onboarding = await apiFromPage(second, "GET", "/me/onboarding");
  expect(onboarding.body).toMatchObject({ state: "completed", path: "manual" });
  await other.close();
});

test("F2: CV-assisted onboarding with review, Digital Twin edit and versions", async ({
  page,
}, testInfo) => {
  await verifiedCandidate(page, "Rowan Example");
  await page.goto("/career/onboarding");
  await page.getByRole("radio", { name: /Upload your CV/ }).check();
  await page.getByRole("button", { name: "Continue" }).click();

  // Upload, scan and extraction states.
  await page.getByLabel("Choose your CV").setInputFiles(SYNTHETIC_CV);
  await expect(
    page.getByText(/Running a security scan on your file…|Reading your CV…|Your CV has been read/),
  ).toBeVisible();
  await expect(page.getByText("Your CV has been read")).toBeVisible({ timeout: 45_000 });
  await page.getByRole("button", { name: "Check the details" }).click();

  // Review: synthetic output labelled; edit one value, reject one item, confirm.
  await expect(page.getByText("Synthetic test output")).toBeVisible();
  await expectAccessible(page, testInfo, "draft-review");
  await page.getByRole("checkbox", { name: /Add: Junior Analyst/ }).uncheck();
  const headline = page.getByLabel("Headline", { exact: true });
  await headline.fill("Senior Data Analyst");
  await page.getByRole("button", { name: /Confirm and add/ }).click();

  // Personal step shows the confirmed values.
  await expect(page.getByLabel("Professional headline")).toHaveValue("Senior Data Analyst");
  await expect(page.getByLabel("City")).toHaveValue("Dubai");
  await page.getByLabel("Career stage").selectOption("experienced");
  await page.getByRole("button", { name: "Save and continue" }).click();
  const profile = (await apiFromPage(page, "GET", "/me/profile")).body as {
    experience: { title: string; source: string }[];
    strength: { blocking: string[] };
  };
  expect(profile.experience.map((e) => [e.title, e.source])).toEqual([["Data Analyst", "cv"]]);
  expect(profile.strength.blocking).toEqual([]);
  await apiFromPage(page, "POST", "/me/onboarding/complete");

  // Digital Twin: edit, then generate two versions.
  await page.goto("/career/profile");
  await expect(page.getByRole("heading", { level: 1, name: "Career Profile" })).toBeVisible();
  await page.getByRole("button", { name: "Generate PDF" }).click();
  await expect(page.getByText("Version 1 (PDF) is ready to download.")).toBeVisible();
  const personal = page.locator("form").filter({ has: page.getByLabel("Professional headline") });
  await personal.getByLabel("Professional headline").fill("Lead Data Analyst");
  await personal.getByRole("button", { name: "Save" }).click();
  await expect(personal.getByText("Saved.")).toBeVisible();
  await page.getByRole("button", { name: "Generate Word document" }).click();
  await expect(page.getByText("Version 2 (DOCX) is ready to download.")).toBeVisible();

  // The original CV and both versions are listed; the first version is unchanged.
  await expect(
    page.getByRole("list", { name: "Uploaded CVs" }).getByText("synthetic-cv.pdf"),
  ).toBeVisible();
  const versions = page.getByRole("list", { name: "Generated CVs" }).getByRole("listitem");
  await expect(versions).toHaveCount(2);
  await expect(versions.nth(1)).toContainText("From an earlier profile");
  const list = (await apiFromPage(page, "GET", "/me/cv-versions")).body as {
    versions: { id: string; number: number }[];
  };
  const first = list.versions.find((v) => v.number === 1);
  const detail = (await apiFromPage(page, "GET", `/me/cv-versions/${first?.id ?? ""}`)).body as {
    snapshot: { headline: string };
  };
  expect(detail.snapshot.headline).toBe("Senior Data Analyst");
  expect(await downloadFirstVersion(page, /Download synthetic-cv\.pdf/)).toBe("synthetic-cv.pdf");
  await expectAccessible(page, testInfo, "career-profile");
});

test("F3: a non-CV file is refused at upload and manual entry stays available", async ({
  page,
}) => {
  await verifiedCandidate(page, "Noor Example");
  await page.goto("/career/onboarding");
  await page.getByRole("radio", { name: /Upload your CV/ }).check();
  await page.getByRole("button", { name: "Continue" }).click();

  // Client-side refusal by type.
  await page.getByLabel("Choose your CV").setInputFiles({
    name: "holiday.png",
    mimeType: "image/png",
    buffer: Buffer.from("not really an image"),
  });
  await expect(page.getByText("Upload a PDF or Word (.docx) file.")).toBeVisible();

  // Server-side refusal: a .pdf name with content that is not a PDF.
  await page.getByLabel("Choose your CV").setInputFiles({
    name: "cv.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("plain text pretending to be a PDF"),
  });
  await expect(page.getByRole("alert").filter({ hasText: /PDF or Word/ })).toBeVisible();
  await page.getByRole("button", { name: "Enter details manually" }).first().click();
  await expect(page.getByRole("heading", { name: "Personal details" })).toBeVisible();
  const documents = (await apiFromPage(page, "GET", "/me/documents")).body as {
    documents: unknown[];
  };
  expect(documents.documents).toEqual([]);
});
