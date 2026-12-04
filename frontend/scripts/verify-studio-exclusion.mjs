/**
 * Verifies that a staging or production build contains no Design System Studio
 * (D-018) and no unprotected application shell previews (Package 1, D-006:
 * /career, /employer, /admin until authentication exists). Run after `next build` with NEXT_PUBLIC_APP_ENV=staging or production:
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
// Keep in sync with src/config/preview.ts and src/config/navigation.ts.
const PREVIEW_PATHS = ["/career", "/employer", "/admin"];
const PREVIEW_MARKER = "cp-shell-preview-v1";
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
  if (!existsSync(file)) continue;
  const content = readFileSync(file, "utf8");
  for (const path of [STUDIO_PATH, ...PREVIEW_PATHS]) {
    // Route paths appear quoted in the manifests, e.g. "/admin" or "/admin/[section]".
    if (content.includes(`"${path}"`) || content.includes(`"${path}/`)) {
      failures.push(`${manifest} references ${path}`);
    }
  }
}

for (const dir of ["design-system", ...PREVIEW_PATHS.map((path) => path.slice(1))]) {
  if (existsSync(join(nextDir, "server", "app", dir))) {
    failures.push(`.next/server/app/${dir} exists`);
  }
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
      const content = readFileSync(path, "utf8");
      if (content.includes(MARKER)) {
        failures.push(`studio marker found in ${path.slice(nextDir.length + 1)}`);
      }
      if (content.includes(PREVIEW_MARKER)) {
        failures.push(`shell preview marker found in ${path.slice(nextDir.length + 1)}`);
      }
    }
  }
}
scan(nextDir);

if (failures.length > 0) {
  console.error(`Development-only routes found in a ${appEnv} build:`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.warn(
  `OK: no Design System Studio or shell previews in the ${appEnv} build (${String(scanned)} output files scanned, routes ${[STUDIO_PATH, ...PREVIEW_PATHS].join(", ")} absent).`,
);
