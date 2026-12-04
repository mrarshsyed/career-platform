import { describe, expect, it } from "vitest";
import nextConfig from "./next.config";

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
});
