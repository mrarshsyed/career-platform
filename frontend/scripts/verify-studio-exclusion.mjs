/**
 * Verifies that a staging or production build contains no Design System Studio
 * (D-018), including the shell previews under /design-system/previews (D-006),
 * and that it does contain the authenticated areas /career, /employer and /admin
 * (Package 2A). Run after `next build` with NEXT_PUBLIC_APP_ENV=staging or production:
 *
 *   NEXT_PUBLIC_APP_ENV=production pnpm build && pnpm verify:studio-excluded
 *
 * Checks: the studio route is absent from the build manifests, no compiled route
 * directory exists for it, the studio and shell-preview marker strings appear in
 * no build output file (server or client), and every protected area is compiled.
 * That the protected areas redirect anonymous callers is verified by the browser
 * tests against the same build (e2e/protected-routes.spec.ts).
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const STUDIO_PATH = "/design-system";
const MARKER = "cp-design-system-studio-v1";
// Keep in sync with src/config/preview.ts and src/lib/auth/access.ts.
const PREVIEW_MARKER = "cp-shell-preview-v1";
const PROTECTED_PATHS = ["/career", "/employer", "/admin"];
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
  // Route paths appear quoted in the manifests, e.g. "/design-system" or "/design-system/[x]".
  if (content.includes(`"${STUDIO_PATH}"`) || content.includes(`"${STUDIO_PATH}/`)) {
    failures.push(`${manifest} references ${STUDIO_PATH}`);
  }
}

if (existsSync(join(nextDir, "server", "app", "design-system"))) {
  failures.push(".next/server/app/design-system exists");
}

const appPaths = join(nextDir, "app-path-routes-manifest.json");
const appRoutes = existsSync(appPaths)
  ? Object.values(JSON.parse(readFileSync(appPaths, "utf8")))
  : [];
for (const path of PROTECTED_PATHS) {
  for (const route of [path, `${path}/[section]`]) {
    if (!appRoutes.includes(route)) failures.push(`protected route ${route} is missing`);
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
  console.error(`The ${appEnv} build failed the route check:`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.warn(
  `OK: no Design System Studio or shell previews in the ${appEnv} build (${String(scanned)} output files scanned, ${STUDIO_PATH} absent); protected routes ${PROTECTED_PATHS.join(", ")} present.`,
);
