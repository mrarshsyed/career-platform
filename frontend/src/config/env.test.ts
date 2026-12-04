import { beforeEach, describe, expect, it, vi } from "vitest";

// env.ts evaluates process.env at import time, so each case re-imports it.
async function loadPublicEnv() {
  const { publicEnv } = await import("./env");
  return publicEnv;
}

describe("publicEnv", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("reads NEXT_PUBLIC_APP_ENV", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "staging");
    await expect(loadPublicEnv()).resolves.toEqual({ appEnvironment: "staging" });
  });

  it("defaults to development outside production builds", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", undefined);
    vi.stubEnv("NODE_ENV", "test");
    await expect(loadPublicEnv()).resolves.toEqual({ appEnvironment: "development" });
  });

  it("fails at import time when a production build has no explicit value", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", undefined);
    vi.stubEnv("NODE_ENV", "production");
    await expect(loadPublicEnv()).rejects.toThrow(/must be set explicitly/);
  });

  it("fails at import time for an invalid value", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "bogus");
    await expect(loadPublicEnv()).rejects.toThrow(/Invalid NEXT_PUBLIC_APP_ENV "bogus"/);
  });
});
