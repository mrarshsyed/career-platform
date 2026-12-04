import type { NextConfig } from "next";

/**
 * Foundation configuration (Milestones 1.1 and 1.2).
 *
 * Kept deliberately minimal. Rendering options such as `cacheComponents`
 * are not enabled here: per D-004 they are chosen per module in later
 * milestones. See docs/FRONTEND_FOUNDATION.md.
 */
const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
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
