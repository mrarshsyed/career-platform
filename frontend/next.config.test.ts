import { describe, expect, it } from "vitest";
import nextConfig, { pageExtensionsFor } from "./next.config";

describe("next.config", () => {
  it("keeps the foundation hardening defaults", () => {
    expect(nextConfig).toMatchObject({
      reactStrictMode: true,
      poweredByHeader: false,
      agentRules: false,
      experimental: { agentUpgrade: false },
    });
  });

  it("leaves the rendering model at the Next.js default until IMP-012 is decided", () => {
    expect(nextConfig).not.toHaveProperty("cacheComponents");
    expect(nextConfig.experimental).not.toHaveProperty("partialPrefetching");
  });

  it("pins the Turbopack root to the frontend directory", () => {
    expect(nextConfig.turbopack?.root).toBe(import.meta.dirname);
  });

  it("registers the studio and shell preview extensions only for development builds (D-018, D-006)", () => {
    expect(pageExtensionsFor("development")).toEqual(["tsx", "ts", "studio.tsx", "preview.tsx"]);
    expect(pageExtensionsFor("staging")).toEqual(["tsx", "ts"]);
    expect(pageExtensionsFor("production")).toEqual(["tsx", "ts"]);
    expect(pageExtensionsFor(null)).toEqual(["tsx", "ts"]);
  });

  it("includes the studio in this test run's development configuration", () => {
    expect(nextConfig.pageExtensions).toContain("studio.tsx");
    expect(nextConfig.pageExtensions).toContain("preview.tsx");
  });
});
