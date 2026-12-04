import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { brand } from "@/config/brand";
import { contrastRatio } from "./contrast";
import { renderTokenCss } from "./css";
import {
  aiStateStyles,
  aiStates,
  densities,
  densityScales,
  experiences,
  motionContexts,
  targetSize,
} from "./experience";
import { palettes, resolveColor, type ColorRef } from "./primitives";
import { contrastMinimum, contrastPairs, semanticColorRoles, themeNames, themes } from "./semantic";
import { directionFor, locales, typeScale } from "./typography";

const generatedPath = join(import.meta.dirname, "..", "..", "styles", "tokens.css");

describe("generated token CSS (D-019)", () => {
  it("is in sync with the TypeScript sources (run `pnpm tokens:generate`)", () => {
    expect(readFileSync(generatedPath, "utf8")).toBe(renderTokenCss());
  });

  it("registers primitives and semantic colors with Tailwind via @theme static", () => {
    const css = renderTokenCss();
    expect(css).toContain("@theme static {");
    expect(css).toContain("--color-primary-600: #4f46e5;");
    expect(css).toContain("--color-primary: var(--color-primary-600);");
    expect(css).toContain("--text-h1--line-height:");
  });

  it("defines each primitive color exactly once", () => {
    const css = renderTokenCss();
    for (const [palette, scale] of Object.entries(palettes)) {
      for (const step of Object.keys(scale)) {
        const matches = css.match(new RegExp(`--color-${palette}-${step}: #`, "g")) ?? [];
        expect(matches, `${palette}-${step}`).toHaveLength(1);
      }
    }
  });

  it("takes brand palettes from the brand configuration", () => {
    expect(palettes.primary).toBe(brand.colors.primary);
    expect(palettes.secondary).toBe(brand.colors.secondary);
    expect(palettes.ai).toBe(brand.colors.ai);
  });

  it("emits a data-theme block for every theme and a no-script system fallback", () => {
    const css = renderTokenCss();
    for (const name of themeNames) expect(css).toContain(`[data-theme="${name}"]`);
    expect(css).toMatch(
      /@media \(prefers-color-scheme: dark\) \{\n {2}:root:not\(\[data-theme\]\)/,
    );
  });
});

describe("design-reference values are preserved", () => {
  it.each([
    ["primary-500", "#6366f1"],
    ["secondary-500", "#a855f7"],
    ["ai-500", "#06b6d4"],
    ["neutral-500", "#78716c"],
    ["success-500", "#22c55e"],
    ["warning-500", "#f59e0b"],
    ["error-500", "#ef4444"],
    ["info-500", "#3b82f6"],
  ] as const)("%s is %s", (ref, hex) => {
    expect(resolveColor(ref)).toBe(hex);
  });
});

describe("themes (D-013)", () => {
  it.each(themeNames)("%s defines every semantic role with an existing primitive", (name) => {
    expect(Object.keys(themes[name].colors).sort()).toEqual([...semanticColorRoles].sort());
    for (const ref of Object.values(themes[name].colors)) {
      expect(() => resolveColor(ref)).not.toThrow();
    }
  });

  const cases = themeNames.flatMap((theme) => contrastPairs.map((pair) => ({ theme, ...pair })));
  it.each(cases)(
    "$theme: $foreground on $background meets WCAG AA ($level)",
    ({ theme, foreground, background, level }) => {
      const colors = themes[theme].colors;
      const ratio = contrastRatio(
        resolveColor(colors[foreground]),
        resolveColor(colors[background]),
      );
      expect(ratio).toBeGreaterThanOrEqual(contrastMinimum[level]);
    },
  );

  it("computes WCAG contrast correctly", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#ffffff")).toBe(1);
    expect(contrastRatio("#4f46e5", "#ffffff")).toBeCloseTo(6.29, 2);
  });
});

describe("brand-foreground on the brand gradient", () => {
  it.each(themeNames)("%s: meets AA against both brand gradient stops", (theme) => {
    const text = resolveColor(themes[theme].colors["brand-foreground"]);
    for (const stop of brand.logo.gradient) {
      expect(contrastRatio(text, resolveColor(stop))).toBeGreaterThanOrEqual(contrastMinimum.text);
    }
  });
});

describe("AI visual language (D-017)", () => {
  const cases = themeNames.flatMap((theme) => aiStates.map((state) => ({ theme, state })));
  it.each(cases)("$theme: $state text meets AA on its surface", ({ theme, state }) => {
    const colors = aiStateStyles[state].colors[theme];
    const surface = resolveColor(colors.surface);
    expect(contrastRatio(resolveColor(colors.foreground), surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(resolveColor(colors.accent), surface)).toBeGreaterThanOrEqual(3);
  });

  it("gives every state a distinct label and meaning", () => {
    const labels = aiStates.map((state) => aiStateStyles[state].label);
    expect(new Set(labels).size).toBe(aiStates.length);
  });

  it("never encodes numeric confidence in token labels or guidance", () => {
    const text = JSON.stringify(aiStateStyles);
    expect(text).not.toMatch(/\d+\s?%/);
  });
});

describe("density (D-015)", () => {
  it("defaults candidate to comfortable, employer to standard, admin to compact", () => {
    expect(experiences.candidate.density).toBe("comfortable");
    expect(experiences.employer.density).toBe("standard");
    expect(experiences.admin.density).toBe("compact");
  });

  it.each(densities)(
    "%s controls are at least the 24 px minimum target (WCAG 2.5.8)",
    (density) => {
      expect(densityScales[density].controlHeight * 16).toBeGreaterThanOrEqual(24);
    },
  );

  it("raises every control to 44 px on coarse pointers", () => {
    expect(targetSize.coarse * 16).toBe(44);
    const css = renderTokenCss();
    expect(css).toContain(
      "--control-height: max(var(--density-control-height), var(--target-min));",
    );
    expect(css).toMatch(/@media \(pointer: coarse\) \{\n {2}:root \{\n {4}--target-min: 2\.75rem;/);
  });

  it("lets an explicit density override the experience default", () => {
    const css = renderTokenCss();
    expect(css).toContain(
      '[data-density="compact"], [data-experience="admin"]:not([data-density]) {',
    );
  });

  it("is ordered from most to least spacious", () => {
    const heights = densities.map((density) => densityScales[density].controlHeight);
    expect([...heights].sort((a, b) => b - a)).toEqual(heights);
  });
});

describe("motion (D-016)", () => {
  it("collapses every duration to 0ms for reduced motion (system and explicit)", () => {
    const css = renderTokenCss();
    const reduceMedia = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    const explicit = css.slice(css.indexOf('[data-motion="reduce"] {'));
    for (const block of [reduceMedia, explicit]) {
      const section = block.slice(0, block.indexOf("}"));
      expect(section).not.toMatch(/duration: [1-9]/);
      expect(section).toContain("--motion-hover-duration: 0ms;");
      expect(section).toContain("--motion-ai-processing-duration: 0ms;");
    }
  });

  it("keeps exits shorter than entrances and interactions fast", () => {
    expect(motionContexts["overlay-exit"].duration).toBe("fast");
    expect(motionContexts.hover.duration).toBe("fast");
  });
});

describe("typography (D-014)", () => {
  it("maps Arabic to RTL and English to LTR", () => {
    expect(directionFor("ar")).toBe("rtl");
    expect(directionFor("en")).toBe("ltr");
    expect(directionFor("unknown")).toBe("ltr");
  });

  it("gives Arabic its own font stack and taller line height", () => {
    expect(locales.ar.fontStack).toBe("arabic");
    expect(locales.ar.lineHeightScale).toBeGreaterThan(locales.en.lineHeightScale);
    const css = renderTokenCss();
    expect(css).toMatch(/:lang\(ar\) \{\n {2}--font-sans: var\(--font-noto-sans-arabic\)/);
  });

  it("uses fluid sizes for display headings", () => {
    expect(typeScale["display-xl"].size).toMatch(/^clamp\(/);
    expect(typeScale["body-md"].size).toBe("1rem");
  });

  it("references only self-hosted font variables (no external font URLs)", () => {
    expect(renderTokenCss()).not.toMatch(/fonts\.googleapis|https?:\/\//);
  });
});

it("ColorRef type accepts real tokens", () => {
  const ref: ColorRef = "neutral-0";
  expect(resolveColor(ref)).toBe("#ffffff");
  expect(() => resolveColor("neutral-42" as ColorRef)).toThrow(/Unknown color token/);
});
