// @vitest-environment node
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

/**
 * Guard for IMP-014. Plugins bundled by eslint-config-next@16.5.0 declare
 * ESLint <= 9 peers while ESLint 10 is used. A per-rule run of all 188 rules
 * of eslint-plugin-react, eslint-plugin-jsx-a11y and eslint-plugin-import
 * (docs/audit-logs/milestone-1.2/eslint-plugin-compat.log) found exactly these
 * rules crashing, because they call SourceCode methods removed in ESLint 10.
 * They must stay disabled until the plugins support ESLint 10.
 */
const CRASHING_ON_ESLINT_10 = [
  "react/jsx-curly-spacing",
  "react/jsx-equals-spacing",
  "react/jsx-one-expression-per-line",
  "react/jsx-space-before-closing",
  "react/jsx-tag-spacing",
  "import/order",
];

const SAMPLE_FILES = [
  "src/app/page.tsx",
  "src/config/env.ts",
  "e2e/foundation.spec.ts",
  "eslint.config.mjs",
];

function isEnabled(setting: unknown): boolean {
  const level: unknown = Array.isArray(setting) ? setting[0] : setting;
  return level !== undefined && level !== 0 && level !== "off";
}

describe("eslint.config.mjs", () => {
  const eslint = new ESLint({ cwd: import.meta.dirname });

  it.each(SAMPLE_FILES)("enables the core rule sets for %s", async (file) => {
    const config = (await eslint.calculateConfigForFile(file)) as {
      rules: Record<string, unknown>;
    };
    expect(isEnabled(config.rules["no-console"])).toBe(true);
    expect(isEnabled(config.rules["@next/next/no-html-link-for-pages"])).toBe(true);
  });

  it.each(SAMPLE_FILES)("keeps rules that crash on ESLint 10 disabled for %s", async (file) => {
    const config = (await eslint.calculateConfigForFile(file)) as {
      rules: Record<string, unknown>;
    };
    const active = CRASHING_ON_ESLINT_10.filter((rule) => isEnabled(config.rules[rule]));
    expect(active).toEqual([]);
  });

  it("applies jsx-a11y strict and type-aware rules to TSX files", async () => {
    const config = (await eslint.calculateConfigForFile("src/app/page.tsx")) as {
      rules: Record<string, unknown>;
    };
    expect(isEnabled(config.rules["jsx-a11y/no-noninteractive-element-interactions"])).toBe(true);
    expect(isEnabled(config.rules["@typescript-eslint/no-floating-promises"])).toBe(true);
  });
});
