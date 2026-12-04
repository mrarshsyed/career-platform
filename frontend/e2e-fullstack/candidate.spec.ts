import { expect, test } from "@playwright/test";
import { linkFromMail, PASSWORD, setPasswordFromLink, signIn, uniqueEmail } from "./support";

const NEW_PASSWORD = "e2e-only-new-passphrase-4402";

test("a candidate registers, verifies, signs in, recovers the account and signs out", async ({
  page,
  browser,
}) => {
  const email = uniqueEmail("candidate");

  // Register.
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Casey Candidate");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();

  // Sign-in is refused before verification.
  await signIn(page, email);
  await expect(page.getByText("Verify your email address before signing in.")).toBeVisible();

  // Verify (single use).
  const verifyLink = await linkFromMail(email, "/verify-email");
  await page.goto(verifyLink);
  await page.getByRole("button", { name: "Confirm my email address" }).click();
  await expect(page.getByText("Email verified")).toBeVisible();
  await page.goto(verifyLink);
  await page.getByRole("button", { name: "Confirm my email address" }).click();
  await expect(
    page.getByText("This link is invalid, has expired or was already used."),
  ).toBeVisible();

  // Sign in and reach the career area (next path preserved).
  await signIn(page, email, PASSWORD, "/career/grow");
  await expect(page).toHaveURL(/\/career\/grow$/);
  await expect(page.locator('[data-experience="candidate"]')).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Grow" })).toBeVisible();
  await page.getByRole("button", { name: "Account menu" }).click();
  await expect(page.getByText("Casey Candidate")).toBeVisible();
  await page.keyboard.press("Escape");

  // A candidate is denied the employer and admin areas.
  for (const path of ["/employer", "/admin"]) {
    await page.goto(path);
    await expect(
      page.getByRole("heading", { level: 1, name: "You do not have access to this area" }),
    ).toBeVisible();
    await expect(page.locator("[data-experience]")).toHaveCount(0);
  }

  // Recover the account from another browser; the first session is revoked.
  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await otherPage.goto("/password-reset");
  await otherPage.getByLabel("Email").fill(email);
  await otherPage.getByRole("button", { name: "Send reset link" }).click();
  await expect(otherPage.getByText("If an account uses that address")).toBeVisible();
  const resetLink = await linkFromMail(email, "/password-reset/confirm");
  await setPasswordFromLink(otherPage, resetLink, NEW_PASSWORD);

  // The reset link is single-use.
  await otherPage.goto(resetLink);
  await otherPage.getByLabel(/^New password/).fill("e2e-only-third-passphrase-1");
  await otherPage.getByLabel("Confirm new password").fill("e2e-only-third-passphrase-1");
  await otherPage.getByRole("button", { name: "Set password" }).click();
  await expect(otherPage.getByText("This link cannot be used")).toBeVisible();
  await other.close();

  await page.goto("/career");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fcareer/);

  // The old password fails; the new one works. Then sign out.
  await signIn(page, email, PASSWORD);
  await expect(page.getByText("The email or password is incorrect.")).toBeVisible();
  await signIn(page, email, NEW_PASSWORD);
  await expect(page).toHaveURL(/\/career$/);
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  await page.goto("/career");
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fcareer/);
});

test("a password-reset request looks the same for unknown addresses", async ({ page }) => {
  await page.goto("/password-reset");
  await page.getByLabel("Email").fill(uniqueEmail("nobody"));
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("If an account uses that address")).toBeVisible();
});
