import { expect, test, type Browser, type Page } from "@playwright/test";
import {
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
 * Package 6B (docs/package-6b/ACCEPTANCE_TESTS.md): a platform admin without the
 * catalogue permission sees a notice; an operator grants `manage_catalogue`; the
 * admin, in the same session, creates an occupation and a skill, links them with a
 * basis, and approves all three. Synthetic records only (DEC-6B-11).
 */

async function adminPage(browser: Browser, email: string): Promise<Page> {
  const context = await browser.newContext();
  const page = await context.newPage();
  await setPasswordFromLink(page, await linkFromMail(email, "/password-reset/confirm"));
  await signIn(page, email, PASSWORD);
  await expect(page).toHaveURL(/\/mfa$/);
  await enrollMfa(page);
  await expect(page).toHaveURL(/\/admin$/);
  return page;
}

test("create an occupation and a skill, link them with a basis, approve all three", async ({
  browser,
}, testInfo) => {
  const stamp = String(Date.now());
  const occupation = `Synthetic Surveyor ${stamp}`;
  const skill = `Synthetic Mapping ${stamp}`;
  const basis = "Synthetic basis written for the browser test; not market data.";

  const admin = uniqueEmail("p6b-admin");
  manage("provision_platform_admin", "--email", admin, "--name", "Cato Curator");
  const page = await adminPage(browser, admin);

  // 1. Without the grant: a notice, no data and no controls.
  await page.goto("/admin/master-data");
  await expect(page.getByRole("heading", { name: "Master data" })).toBeVisible();
  await expect(page.getByText("Catalogue management permission required")).toBeVisible();
  await expect(page.getByRole("button", { name: /Create draft/ })).toHaveCount(0);

  // 2. An operator grants the permission; the same session can now manage the catalogue.
  manage("grant_platform_permission", "--email", admin, "--permission", "manage_catalogue");
  await page.reload();

  // 3. Create a skill (draft), then approve it.
  await page.getByRole("button", { name: "Skills", exact: true }).click();
  await expect(page.getByRole("button", { name: "Skills", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.locator("#new-name").fill(skill);
  await page.locator("#new-aliases").fill(`Map Synth ${stamp}`);
  await page.getByRole("button", { name: "Create draft skill" }).click();
  await expect(page.getByText(`${skill} created as a draft.`)).toBeVisible();
  await page.getByRole("button", { name: "Approve skill" }).click();
  await expect(page.getByText(`${skill} approved.`)).toBeVisible();

  // 4. Create an occupation with an alias; a duplicate alias is refused.
  await page.getByRole("button", { name: "Occupations", exact: true }).click();
  await page.locator("#new-name").fill(occupation);
  await page.locator("#new-aliases").fill(`Land Synth ${stamp}`);
  await page.getByRole("button", { name: "Create draft occupation" }).click();
  await expect(page.getByText(`${occupation} created as a draft.`)).toBeVisible();
  await page.locator("#new-name").fill(`land synth ${stamp}`);
  await page.getByRole("button", { name: "Create draft occupation" }).click();
  await expect(page.getByText(`is used by ${occupation} (draft)`, { exact: false })).toBeVisible();

  // 5. Link the skill with a basis.
  // The picker searches on the server by name or alias (review fix): find the skill by its alias.
  await page.getByLabel("Search skills by name or alias").fill(`Map Synth ${stamp}`);
  await page.getByRole("button", { name: "Search skills" }).click();
  await expect(page.getByText(`1 matching skill for “Map Synth ${stamp}”.`)).toBeVisible();
  await page.locator("#link-skill").selectOption({ label: `${skill} (Map Synth ${stamp})` });
  await page.locator("#link-basis").fill(basis);
  await page.getByRole("button", { name: "Add link" }).click();
  await expect(page.getByText("Link added as a draft.")).toBeVisible();
  const links = page.getByRole("table", { name: "Linked skills" });
  await expect(links).toContainText(basis);

  // 6. Approve the occupation, then the link (both ends approved, basis recorded).
  await page.getByRole("button", { name: "Approve occupation" }).click();
  await expect(page.getByText(`${occupation} approved.`)).toBeVisible();
  await links.getByRole("button", { name: `Approve link to ${skill}` }).click();
  await expect(page.getByText(`Link to ${skill} approved.`)).toBeVisible();
  await expect(links.getByRole("row", { name: new RegExp(skill) })).toContainText("Approved");
  await expect(page.getByRole("list", { name: "History" })).toContainText(
    "Approved by Cato Curator",
  );

  // 7. All three appear as approved.
  await page.locator("#catalogue-status").selectOption("approved");
  const listing = page.getByRole("table", { name: "Occupations" });
  await expect(listing.getByRole("row", { name: new RegExp(occupation) })).toContainText(
    "Approved",
  );
  await expectAccessible(page, testInfo, "admin-master-data");

  // 8. Removing the grant takes effect in the open session.
  manage("revoke_platform_permission", "--email", admin, "--permission", "manage_catalogue");
  await page.reload();
  await expect(page.getByText("Catalogue management permission required")).toBeVisible();
  await page.context().close();
});
