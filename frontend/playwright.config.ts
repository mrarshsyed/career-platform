import { defineConfig, devices, type Project } from "@playwright/test";

/**
 * Browser tests (Milestone 1.2). See docs/TESTING_AND_CI.md.
 *
 * Tests run against a production build (`next build` + `next start`).
 * Screenshot baselines are only authoritative when produced in the pinned
 * Playwright container (mcr.microsoft.com/playwright:v1.65.2-noble) used by CI.
 */

const PORT = Number(process.env.PLAYWRIGHT_PORT ?? 3100);
const BASE_URL = `http://127.0.0.1:${String(PORT)}`;
const isCI = Boolean(process.env.CI);

// Local escape hatch only: run Chromium projects with an already installed
// Chromium binary when `playwright install` is not possible. Never set in CI.
const chromiumExecutable = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
const chromiumLaunch = chromiumExecutable
  ? { launchOptions: { executablePath: chromiumExecutable } }
  : {};

const projects: Project[] = [
  // Desktop, 1280×720
  { name: "desktop-chromium", use: { ...devices["Desktop Chrome"], ...chromiumLaunch } },
  { name: "desktop-firefox", use: { ...devices["Desktop Firefox"] } },
  { name: "desktop-webkit", use: { ...devices["Desktop Safari"] } },
  // Tablet, 768×1024 (touch, WebKit)
  { name: "tablet-webkit", use: { ...devices["iPad Mini"] } },
  // Mobile: device emulation with touch and mobile viewport meta handling
  { name: "mobile-chromium", use: { ...devices["Pixel 7"], ...chromiumLaunch } },
  { name: "mobile-webkit", use: { ...devices["iPhone 15"] } },
  // Firefox has no mobile emulation (isMobile is unsupported), so this project
  // covers a narrow phone-sized viewport with the Gecko engine.
  {
    name: "narrow-firefox",
    use: { ...devices["Desktop Firefox"], viewport: { width: 390, height: 844 } },
  },
];

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  // No retries: a flaky test must be fixed, not hidden.
  retries: 0,
  workers: isCI ? 2 : undefined,
  timeout: 30_000,
  reporter: isCI
    ? [["github"], ["list"], ["html", { open: "never" }]]
    : [["list"], ["html", { open: "never" }]],
  // Baselines are never written implicitly; a missing or changed screenshot fails.
  // Update deliberately with `--update-snapshots` (see docs/TESTING_AND_CI.md).
  updateSnapshots: "none",
  snapshotPathTemplate:
    "{testDir}/__screenshots__/{testFilePath}/{arg}-{projectName}-{platform}{ext}",
  expect: {
    toHaveScreenshot: {
      animations: "disabled",
      caret: "hide",
      scale: "css",
      // Strict comparison. Visual tolerance is a pending owner decision
      // (docs/DECISIONS.md); Playwright's default per-pixel threshold applies
      // and no differing pixels are allowed.
      maxDiffPixels: 0,
    },
  },
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    colorScheme: "light",
    locale: "en-GB",
    timezoneId: "UTC",
    reducedMotion: "reduce",
  },
  projects,
  webServer: {
    command: `pnpm build && pnpm start --hostname 127.0.0.1 --port ${String(PORT)}`,
    url: BASE_URL,
    reuseExistingServer: !isCI,
    timeout: 240_000,
    stdout: "pipe",
    stderr: "pipe",
    env: {
      // Explicit environment for the local production build under test.
      NEXT_PUBLIC_APP_ENV: "development",
      NEXT_TELEMETRY_DISABLED: "1",
    },
  },
});
