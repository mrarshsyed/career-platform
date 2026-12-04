/**
 * Verifies that a staging or production build contains no Design System Studio
 * (D-018). Run after `next build` with NEXT_PUBLIC_APP_ENV=staging or production:
 *
 *   NEXT_PUBLIC_APP_ENV=production pnpm build && pnpm verify:studio-excluded
 *
 * Checks: the route is absent from the build manifests, no compiled route
 * directory exists for it, and the studio's unique marker string appears in no
 * build output file (server or client).
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const STUDIO_PATH = "/design-system";
const MARKER = "cp-design-system-studio-v1";
const nextDir = join(import.meta.dirname, "..", ".next");
const failures = [];

if (!existsSync(nextDir)) {
  console.error("No .next directory. Run `next build` first.");
  process.exit(1);
}

const appEnv = process.env.NEXT_PUBLIC_APP_ENV;
if (appEnv !== "staging" && appEnv !== "production") {
  console.error(
    `NEXT_PUBLIC_APP_ENV must be "staging" or "production" for this check (got ${JSON.stringify(appEnv)}).`,
  );
  process.exit(1);
}

for (const manifest of [
  "app-path-routes-manifest.json",
  "routes-manifest.json",
  "prerender-manifest.json",
]) {
  const file = join(nextDir, manifest);
  if (existsSync(file) && readFileSync(file, "utf8").includes(STUDIO_PATH)) {
    failures.push(`${manifest} references ${STUDIO_PATH}`);
  }
}

if (existsSync(join(nextDir, "server", "app", "design-system"))) {
  failures.push(".next/server/app/design-system exists");
}

let scanned = 0;
function scan(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (entry === "cache") continue;
    const stats = statSync(path);
    if (stats.isDirectory()) {
      scan(path);
    } else if (/\.(js|mjs|cjs|json|html|rsc|txt|map|css|body|meta)$/.test(entry)) {
      scanned += 1;
      if (readFileSync(path, "utf8").includes(MARKER)) {
        failures.push(`studio marker found in ${path.slice(nextDir.length + 1)}`);
      }
    }
  }
}
scan(nextDir);

if (failures.length > 0) {
  console.error(`Design System Studio found in a ${appEnv} build:`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.warn(
  `OK: no Design System Studio in the ${appEnv} build (${String(scanned)} output files scanned, route ${STUDIO_PATH} absent).`,
);
