import { describe, expect, it } from "vitest";
import { APP_ENVIRONMENTS } from "./app-environment";
import { isStudioEnabled } from "./studio";

describe("Design System Studio availability (D-018)", () => {
  it("is enabled only for development", () => {
    expect(APP_ENVIRONMENTS.filter((env) => isStudioEnabled(env))).toEqual(["development"]);
  });

  it("fails closed when the environment is unknown", () => {
    expect(isStudioEnabled(null)).toBe(false);
  });
});
