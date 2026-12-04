import { defineConfig, devices } from "@playwright/test";

/**
 * Full-stack browser tests (Package 2A): a staging build of the frontend against
 * the real Django backend and PostgreSQL. The backend must already be running on
 * BACKEND_INTERNAL_URL with DJANGO_ENV=development and EMAIL_FILE_PATH set to
 * E2E_MAIL_DIR (CI starts it in the pinned Python image; see docs/TESTING_AND_CI.md).
 * Operator commands run through E2E_MANAGE (for example
 * "docker exec cp-backend python manage.py").
 */
const PORT = Number(process.env.PLAYWRIGHT_PORT ?? 3200);
const BASE_URL = `http://127.0.0.1:${String(PORT)}`;
const BACKEND = process.env.BACKEND_INTERNAL_URL ?? "http://127.0.0.1:8000";
const chromiumExecutable = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;

export default defineConfig({
  testDir: "./e2e-fullstack",
  // Shared backend state and per-email rate limits: run serially.
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  timeout: 60_000,
  reporter: process.env.CI
    ? [
        ["github"],
        ["list"],
        ["html", { open: "never", outputFolder: "playwright-report-fullstack" }],
      ]
    : [["list"]],
  outputDir: "test-results-fullstack",
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    locale: "en-GB",
    timezoneId: "UTC",
  },
  projects: [
    {
      name: "fullstack-chromium",
      use: {
        ...devices["Desktop Chrome"],
        ...(chromiumExecutable ? { launchOptions: { executablePath: chromiumExecutable } } : {}),
      },
    },
  ],
  webServer: {
    command: `pnpm build && pnpm start --hostname 127.0.0.1 --port ${String(PORT)}`,
    url: `${BASE_URL}/sign-in`,
    reuseExistingServer: false,
    timeout: 240_000,
    stdout: "pipe",
    stderr: "pipe",
    env: {
      // A staging build: the studio and shell previews must be absent.
      NEXT_PUBLIC_APP_ENV: "staging",
      BACKEND_INTERNAL_URL: BACKEND,
      NEXT_TELEMETRY_DISABLED: "1",
    },
  },
});
