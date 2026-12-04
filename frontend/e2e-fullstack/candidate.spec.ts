import { expect, test, type Page } from "@playwright/test";
import {
  apiFromPage,
  linkFromMail,
  PASSWORD,
  setPasswordFromLink,
  signIn,
  uniqueEmail,
} from "./support";

const NEW_PASSWORD = "e2e-only-new-passphrase-4402";

test("a candidate registers, verifies by setting a password, signs in, recovers the account and signs out", async ({
  page,
  browser,
}) => {
  const email = uniqueEmail("candidate");

  // Register.
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Casey Candidate");
  await page.getByLabel("Email").fill(email);
  // No password at registration: the mailbox owner chooses it from the email link.
  await expect(page.getByLabel(/password/i)).toHaveCount(0);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();

  // Nothing can sign in before verification: the account has no password yet.
  await signIn(page, email);
  await expect(page.getByText("The email or password is incorrect.")).toBeVisible();

  // Verify by choosing the password (single use).
  const verifyLink = await linkFromMail(email, "/verify-email");
  await verifyWithPassword(page, verifyLink, PASSWORD);
  await expect(page.getByText("Email verified")).toBeVisible();
  await verifyWithPassword(page, verifyLink, NEW_PASSWORD);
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

  // A failed sign-out keeps the page, says so and allows a retry.
  await page.route("**/api/v1/auth/logout", (route) => route.abort("failed"));
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Sign-out failed" })).toBeVisible();
  await expect(page).toHaveURL(/\/career$/);
  expect((await apiFromPage(page, "GET", "/me")).status).toBe(200); // still signed in

  // Retrying once the backend is reachable signs out and only then leaves the page.
  await page.unroute("**/api/v1/auth/logout");
  await page.getByRole("button", { name: "Try again" }).click();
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

async function verifyWithPassword(page: Page, link: string, password: string) {
  await page.goto(link);
  await page.getByLabel(/^Choose a password/).fill(password);
  await page.getByLabel(/^Confirm password/).fill(password);
  await page.getByRole("button", { name: "Verify email and set password" }).click();
}
