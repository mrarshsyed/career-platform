import type { NextConfig } from "next";
import { resolveAppEnvironment, type AppEnvironment } from "./src/config/app-environment.ts";
import { isShellPreviewEnabled, PREVIEW_PAGE_EXTENSION } from "./src/config/preview.ts";
import { isStudioEnabled, STUDIO_PAGE_EXTENSION } from "./src/config/studio.ts";

/**
 * Environment as seen while loading the config. An invalid or missing value in a
 * production build is reported by the app itself (fail closed); here it only
 * means "not development", so the Design System Studio is left out.
 */
function configEnvironment(): AppEnvironment | null {
  try {
    return resolveAppEnvironment(process.env.NEXT_PUBLIC_APP_ENV, process.env.NODE_ENV);
  } catch {
    return null;
  }
}

/**
 * Route files named `*.studio.tsx` (Design System Studio, D-018) and
 * `*.preview.tsx` (unprotected application shell previews, Package 1 / D-006)
 * exist only in development builds. Staging and production builds never
 * compile those routes or their code.
 */
export function pageExtensionsFor(appEnvironment: AppEnvironment | null): string[] {
  return [
    "tsx",
    "ts",
    ...(isStudioEnabled(appEnvironment) ? [STUDIO_PAGE_EXTENSION] : []),
    ...(isShellPreviewEnabled(appEnvironment) ? [PREVIEW_PAGE_EXTENSION] : []),
  ];
}

/**
 * Foundation configuration (Milestones 1.1–1.3, Package 1).
 *
 * Kept deliberately minimal. Rendering options such as `cacheComponents`
 * are not enabled here: per D-004 they are chosen per module in later
 * milestones. See docs/FRONTEND_FOUNDATION.md.
 */
const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  pageExtensions: pageExtensionsFor(configEnvironment()),
  // Do not let `next dev` generate or rewrite AGENTS.md / CLAUDE.md files.
  // Repository agent rules are owned by the root AGENTS.md (governance, D-010).
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  turbopack: {
    // Pin the workspace root to frontend/ so Next.js does not infer the
    // repository root (which contains design-reference/ with its own lockfile).
    root: import.meta.dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
