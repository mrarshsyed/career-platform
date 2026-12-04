import { describe, expect, it } from "vitest";
import { APP_ENVIRONMENTS, isAppEnvironment, resolveAppEnvironment } from "./app-environment";

describe("resolveAppEnvironment", () => {
  it.each(APP_ENVIRONMENTS)("accepts the explicit value %s in every NODE_ENV", (value) => {
    expect(resolveAppEnvironment(value, "development")).toBe(value);
    expect(resolveAppEnvironment(value, "test")).toBe(value);
    expect(resolveAppEnvironment(value, "production")).toBe(value);
  });

  it.each([undefined, ""])("defaults %j to development outside production builds", (missing) => {
    expect(resolveAppEnvironment(missing, "development")).toBe("development");
    expect(resolveAppEnvironment(missing, "test")).toBe("development");
    expect(resolveAppEnvironment(missing, undefined)).toBe("development");
  });

  it.each([undefined, ""])("fails closed for %j in production builds", (missing) => {
    expect(() => resolveAppEnvironment(missing, "production")).toThrow(
      /NEXT_PUBLIC_APP_ENV must be set explicitly for production builds/,
    );
  });

  it("explains how to run a local production build", () => {
    expect(() => resolveAppEnvironment(undefined, "production")).toThrow(
      /NEXT_PUBLIC_APP_ENV=development.*\.env\.local/,
    );
  });

  it.each(["bogus", "Production", " staging", "staging ", "prod", "dev"])(
    "rejects the invalid value %j",
    (invalid) => {
      expect(() => resolveAppEnvironment(invalid, "development")).toThrow(
        `Invalid NEXT_PUBLIC_APP_ENV "${invalid}". Expected one of: development, staging, production.`,
      );
      expect(() => resolveAppEnvironment(invalid, "production")).toThrow(/Invalid/);
    },
  );
});

describe("isAppEnvironment", () => {
  it("recognises only the three approved environments", () => {
    expect(APP_ENVIRONMENTS).toEqual(["development", "staging", "production"]);
    expect(isAppEnvironment("staging")).toBe(true);
    expect(isAppEnvironment("preview")).toBe(false);
    expect(isAppEnvironment("")).toBe(false);
  });
});
