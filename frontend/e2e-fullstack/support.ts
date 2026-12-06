import { execFileSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, type TestInfo } from "@playwright/test";

export const PASSWORD = "e2e-only-passphrase-7781";
const MAIL_DIR = process.env.E2E_MAIL_DIR ?? join(process.cwd(), "..", "backend", ".e2e-mail");
const MANAGE = (process.env.E2E_MANAGE ?? "../backend/.venv/bin/python ../backend/manage.py").split(
  " ",
);

/** Unique synthetic address per test run (development data is synthetic only, D-008). */
export function uniqueEmail(label: string): string {
  return `${label}-${String(Date.now())}-${String(Math.floor(Math.random() * 1e6))}@example.test`;
}

/**
 * Resets the per-IP sign-in rate limit (30/hour) that every spec shares, because the
 * whole suite signs in from one address. For a spec whose journey needs sign-ins the
 * others cannot absorb; the limit itself is covered by the backend tests. Only the
 * sign-in counters are removed; nothing else in the cache is touched.
 */
export function resetSignInLimit(): void {
  manage(
    "shell",
    "-c",
    [
      "from django.db import connection",
      "connection.cursor().execute(\"DELETE FROM cp_cache WHERE cache_key LIKE '%throttle_login_ip_%'\")",
    ].join("; "),
  );
}

/** Run an operator command on the backend (controlled provisioning). */
export function manage(...args: string[]): string {
  const [command, ...prefix] = MANAGE;
  if (!command) throw new Error("E2E_MANAGE is empty");
  return execFileSync(command, [...prefix, ...args], { encoding: "utf8" });
}

function messagesFor(email: string): string[] {
  const files = readdirSync(MAIL_DIR)
    .map((name) => join(MAIL_DIR, name))
    .sort((a, b) => statSync(a).mtimeMs - statSync(b).mtimeMs);
  // Django's file backend can write several messages into one file (one per worker
  // connection), each followed by a line of 79 dashes. Split them, so a link is only
  // ever taken from a message addressed to this recipient (IMP-087).
  const header = new RegExp(`^To: ${email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\r?$`, "m");
  return files
    .flatMap((file) => readFileSync(file, "utf8").split(/^-{79}$/m))
    .filter((message) => header.test(message));
}

/** Newest link to `path` in mail sent to `email`, polling until it arrives. */
export async function linkFromMail(email: string, path: string, after = 0): Promise<string> {
  let link: string | undefined;
  await expect
    .poll(
      () => {
        const pattern = new RegExp(
          `https?://[^\\s]+${path.replace(/\//g, "\\/")}\\?uid=[^\\s]+`,
          "g",
        );
        const links = messagesFor(email).flatMap((body) => body.match(pattern) ?? []);
        link = links.length > after ? links.at(-1) : undefined;
        return link;
      },
      { timeout: 10_000 },
    )
    .toBeTruthy();
  return new URL(link ?? "").pathname + new URL(link ?? "").search;
}

export function mailCount(email: string): number {
  return readdirSafe().length === 0 ? 0 : messagesFor(email).length;
}

function readdirSafe(): string[] {
  try {
    return readdirSync(MAIL_DIR);
  } catch {
    return [];
  }
}

/** RFC 6238 TOTP (SHA-1, 30 s, 6 digits), as authenticator apps compute it. */
export function totp(secretBase32: string, offsetSteps = 0): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const char of secretBase32.replace(/=+$/, "").toUpperCase()) {
    bits += alphabet.indexOf(char).toString(2).padStart(5, "0");
  }
  const key = Buffer.from(bits.match(/.{8}/g)?.map((byte) => parseInt(byte, 2)) ?? []);
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 1000 / 30) + offsetSteps));
  const hmac = createHmac("sha1", key).update(counter).digest();
  const offset = (hmac.at(-1) ?? 0) & 0xf;
  const code = (hmac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000;
  return code.toString().padStart(6, "0");
}

export async function signIn(page: Page, email: string, password = PASSWORD, next?: string) {
  await page.goto(next ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

export async function setPasswordFromLink(page: Page, link: string, password = PASSWORD) {
  await page.goto(link);
  await page.getByLabel(/^New password/).fill(password);
  await page.getByLabel("Confirm new password").fill(password);
  await page.getByRole("button", { name: "Set password" }).click();
  await expect(page.getByText("Password set")).toBeVisible();
}

/** Completes TOTP enrollment on /mfa and returns the secret. */
export async function enrollMfa(page: Page): Promise<string> {
  await page.getByRole("button", { name: "Set up two-factor authentication" }).click();
  const secret = (await page.locator("code").first().textContent()) ?? "";
  expect(secret).toMatch(/^[A-Z2-7]+$/);
  await page.getByLabel("6-digit code").fill(totp(secret));
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(
    page.getByRole("list", { name: "Recovery codes" }).getByRole("listitem"),
  ).toHaveCount(10);
  await page.getByRole("button", { name: "I have saved these codes, continue" }).click();
  return secret;
}

/** Same-origin API call from the signed-in page, with the CSRF header. */
export async function apiFromPage(page: Page, method: string, path: string, body?: unknown) {
  return page.evaluate(
    async ({ method, path, body }) => {
      await fetch("/api/v1/auth/csrf");
      const csrf =
        document.cookie
          .split("; ")
          .find((c) => c.startsWith("cp_csrftoken="))
          ?.split("=")[1] ?? "";
      const response = await fetch(`/api/v1${path}`, {
        method,
        headers: { "content-type": "application/json", "X-CSRFToken": csrf },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      return {
        status: response.status,
        body: (await response.json().catch(() => null)) as unknown,
      };
    },
    { method, path, body },
  );
}

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22a", "wcag22aa", "best-practice"];

export async function expectAccessible(page: Page, testInfo: TestInfo, name: string) {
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
export async function verifiedCandidate(
  page: Page,
  fullName: string,
  label = "p3",
): Promise<string> {
  const email = uniqueEmail(label);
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

/**
 * A verified candidate created on the backend, then signed in through the UI. Use it in
 * specs that do not test registration: the specs share the per-IP registration throttle
 * (10/hour), and registration itself is covered by the candidate, onboarding and
 * public-journey specs. Synthetic records only.
 */
export async function seededCandidate(
  page: Page,
  fullName: string,
  label = "seeded",
): Promise<string> {
  const email = uniqueEmail(label);
  manage(
    "shell",
    "-c",
    [
      "from django.utils import timezone",
      "from apps.identity.models import User",
      `User.objects.create_user(email="${email}", password="${PASSWORD}", ` +
        `full_name="${fullName}", is_candidate=True, email_verified_at=timezone.now())`,
    ].join("; "),
  );
  await signIn(page, email);
  await expect(page).toHaveURL(/\/career$/);
  return email;
}
