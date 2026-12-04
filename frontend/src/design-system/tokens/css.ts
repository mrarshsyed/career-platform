/**
 * Renders every token layer to CSS for Tailwind CSS 4 (D-019).
 *
 * The TypeScript modules in this folder are the only source of token values.
 * `scripts/generate-tokens.ts` writes the output to `src/styles/tokens.css`, and a
 * unit test fails if the committed file differs from this function's output.
 */
import { brand } from "../../config/brand.ts";
import { componentTokens } from "./component.ts";
import {
  aiStateStyles,
  aiStates,
  defaultDensity,
  densities,
  densityScales,
  experiences,
  motionContexts,
  targetSize,
  type Density,
  type Experience,
} from "./experience.ts";
import { duration, easing, palettes, radius, resolveColor, shadow } from "./primitives.ts";
import type { ColorRef } from "./primitives.ts";
import { defaultTheme, themes, type ThemeName } from "./semantic.ts";
import { fontStacks, locales, typeScale } from "./typography.ts";

const HEADER = `/*
 * GENERATED FILE. DO NOT EDIT.
 * Source: src/design-system/tokens/*.ts and src/config/brand.ts
 * Regenerate: pnpm tokens:generate (a unit test fails when this file is stale).
 * Documentation: docs/DESIGN_SYSTEM.md
 */`;

type Declarations = readonly (readonly [name: string, value: string])[];

function block(selector: string, declarations: Declarations, indent = ""): string {
  const body = declarations.map(([name, value]) => `${indent}  ${name}: ${value};`).join("\n");
  return `${indent}${selector} {\n${body}\n${indent}}`;
}

const colorVar = (ref: ColorRef) => `var(--color-${ref})`;

function primitiveDeclarations(): Declarations {
  const out: [string, string][] = [];
  for (const [palette, scale] of Object.entries(palettes)) {
    for (const [step, value] of Object.entries(scale)) {
      out.push([`--color-${palette}-${step}`, value]);
    }
  }
  for (const [name, value] of Object.entries(radius)) out.push([`--radius-${name}`, value]);
  for (const [name, value] of Object.entries(shadow)) out.push([`--shadow-${name}`, value]);
  for (const [name, value] of Object.entries(easing)) out.push([`--ease-${name}`, value]);
  out.push(["--font-sans", fontStacks.sans]);
  out.push(["--font-arabic", fontStacks.arabic]);
  out.push(["--font-mono", fontStacks.mono]);
  for (const [name, style] of Object.entries(typeScale)) {
    out.push([`--text-${name}`, style.size]);
    out.push([`--text-${name}--line-height`, style.lineHeight]);
    out.push([`--text-${name}--font-weight`, String(style.weight)]);
    if ("letterSpacing" in style) out.push([`--text-${name}--letter-spacing`, style.letterSpacing]);
  }
  return out;
}

function themeColorDeclarations(name: ThemeName): Declarations {
  return Object.entries(themes[name].colors).map(([role, ref]) => [
    `--color-${role}`,
    colorVar(ref),
  ]);
}

function themeDeclarations(name: ThemeName): Declarations {
  const ai = aiStates.flatMap((state) => {
    const colors = aiStateStyles[state].colors[name];
    return [
      [`--ai-${state}-surface`, colorVar(colors.surface)],
      [`--ai-${state}-border`, colorVar(colors.border)],
      [`--ai-${state}-foreground`, colorVar(colors.foreground)],
      [`--ai-${state}-accent`, colorVar(colors.accent)],
    ] as const;
  });
  return [["color-scheme", themes[name].colorScheme], ...themeColorDeclarations(name), ...ai];
}

const rem = (value: number) => `${String(value)}rem`;

function densityDeclarations(density: Density): Declarations {
  const scale = densityScales[density];
  return [
    ["--density-control-height", rem(scale.controlHeight)],
    ["--density-control-padding-x", rem(scale.controlPaddingX)],
    ["--density-control-font-size", rem(scale.controlFontSize)],
    ["--density-gap", rem(scale.gap)],
    ["--density-section-gap", rem(scale.sectionGap)],
    ["--density-card-padding", rem(scale.cardPadding)],
    ["--density-row-height", rem(scale.rowHeight)],
  ];
}

function motionDeclarations(reduced: boolean): Declarations {
  const ms = (value: number) => `${String(reduced ? 0 : value)}ms`;
  const out: [string, string][] = Object.entries(duration).map(([name, value]) => [
    `--duration-${name}`,
    ms(value),
  ]);
  for (const [name, context] of Object.entries(motionContexts)) {
    out.push([`--motion-${name}-duration`, ms(duration[context.duration])]);
    out.push([`--motion-${name}-easing`, `var(--ease-${context.easing})`]);
  }
  return out;
}

export function renderTokenCss(): string {
  const sections: string[] = [HEADER];

  sections.push(
    "/* Layers 1–2: primitives and default (light) semantic colors, registered with Tailwind. */",
    block("@theme static", [...primitiveDeclarations(), ...themeColorDeclarations(defaultTheme)]),
  );

  sections.push(
    "/* Layer 2: themes (D-013). The theme script sets data-theme before first paint. */",
  );
  for (const name of Object.keys(themes) as ThemeName[]) {
    const selector =
      name === defaultTheme ? `:root, [data-theme="${name}"]` : `[data-theme="${name}"]`;
    sections.push(block(selector, themeDeclarations(name)));
  }
  sections.push(
    "/* No data-theme (script blocked or storage unavailable): follow the system preference. */",
    `@media (prefers-color-scheme: dark) {\n${block(":root:not([data-theme])", themeDeclarations("dark"), "  ")}\n}`,
  );

  sections.push(
    "/* Layer 4: density (D-015). Explicit data-density wins over the experience default. */",
  );
  sections.push(
    block(":root", [
      ...densityDeclarations(defaultDensity),
      ["--target-min", rem(targetSize.fine)],
      ["--brand-gradient-from", colorVar(brand.logo.gradient[0])],
      ["--brand-gradient-to", colorVar(brand.logo.gradient[1])],
    ]),
  );
  for (const density of densities) {
    const fromExperience = (Object.keys(experiences) as Experience[])
      .filter((experience) => experiences[experience].density === density)
      .map((experience) => `[data-experience="${experience}"]:not([data-density])`);
    sections.push(
      block(
        [`[data-density="${density}"]`, ...fromExperience].join(", "),
        densityDeclarations(density),
      ),
    );
  }
  sections.push(
    `@media (pointer: coarse) {\n${block(":root", [["--target-min", rem(targetSize.coarse)]], "  ")}\n}`,
  );

  sections.push("/* Layer 4: motion (D-016). Durations collapse to 0ms when motion is reduced. */");
  sections.push(block(":root, [data-motion]", motionDeclarations(false)));
  sections.push(
    `@media (prefers-reduced-motion: reduce) {\n${block(":root, [data-motion]", motionDeclarations(true), "  ")}\n}`,
  );
  sections.push(block('[data-motion="reduce"]', motionDeclarations(true)));

  sections.push(
    "/* Layer 3: component tokens. Redeclared where theme, density or motion can change so references resolve locally. */",
    block(
      ":root, [data-theme], [data-density], [data-experience], [data-motion]",
      Object.entries(componentTokens).map(([name, value]) => [`--${name}`, value]),
    ),
  );

  sections.push("/* Language typography (D-014). */");
  for (const [code, locale] of Object.entries(locales)) {
    sections.push(
      block(`:lang(${code})`, [
        ["--font-sans", fontStacks[locale.fontStack]],
        ["font-family", "var(--font-sans)"],
        ["line-height", String(Math.round(1.5 * locale.lineHeightScale * 1000) / 1000)],
      ]),
    );
  }

  return `${sections.join("\n\n")}\n`;
}

/** Resolved (hex) value of a semantic role in a theme, for contrast checks and previews. */
export function resolveThemeColor(
  theme: ThemeName,
  role: keyof (typeof themes)[ThemeName]["colors"],
) {
  return resolveColor(themes[theme].colors[role]);
}
