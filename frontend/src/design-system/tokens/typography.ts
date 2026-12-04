/**
 * Typography tokens and language configuration (D-014).
 *
 * Font files are self-hosted (see `design-system/fonts.ts` and `src/fonts/`).
 * The CSS variables `--font-inter`, `--font-inter-ext`, `--font-noto-sans-arabic` and
 * `--font-jetbrains-mono` are defined by next/font on the <html> element.
 */

const systemSans = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const systemArabic = 'Tahoma, "Geeza Pro", "Segoe UI", sans-serif';
const systemMono = 'ui-monospace, "SF Mono", Menlo, Monaco, "Cascadia Code", monospace';

export const fontStacks = {
  sans: `var(--font-inter), var(--font-inter-ext), ${systemSans}`,
  arabic: `var(--font-noto-sans-arabic), var(--font-inter), var(--font-inter-ext), ${systemArabic}`,
  mono: `var(--font-jetbrains-mono), ${systemMono}`,
} as const;

export type FontStack = keyof typeof fontStacks;

export interface LocaleTypography {
  readonly label: string;
  /** Name of the language in that language. */
  readonly nativeLabel: string;
  readonly dir: "ltr" | "rtl";
  readonly fontStack: Exclude<FontStack, "mono">;
  /**
   * Multiplier for body line height. Arabic script has taller ascenders,
   * descenders and diacritics, so it needs more leading than Latin.
   */
  readonly lineHeightScale: number;
}

/**
 * Supported typography locales. Adding a language means adding an entry (and a
 * font in `fonts.ts` if its script needs one). Translations are out of scope.
 */
export const locales = {
  en: {
    label: "English",
    nativeLabel: "English",
    dir: "ltr",
    fontStack: "sans",
    lineHeightScale: 1,
  },
  ar: {
    label: "Arabic",
    nativeLabel: "العربية",
    dir: "rtl",
    fontStack: "arabic",
    lineHeightScale: 1.15,
  },
} as const satisfies Record<string, LocaleTypography>;

export type LocaleCode = keyof typeof locales;
export const defaultLocale: LocaleCode = "en";

export function directionFor(locale: string): "ltr" | "rtl" {
  return locale in locales ? locales[locale as LocaleCode].dir : "ltr";
}

export const fontWeights = {
  light: 300,
  normal: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  extrabold: 800,
} as const;

export interface TypeStyle {
  /** rem, or a clamp() for fluid display sizes. */
  readonly size: string;
  readonly lineHeight: string;
  readonly weight: number;
  readonly letterSpacing?: string;
  readonly family?: "mono";
}

/**
 * Type scale from design-reference/Guidelines.md. Display sizes and h1 are fluid:
 * they scale with the viewport between a mobile minimum and the reference size.
 */
export const typeScale = {
  "display-xl": {
    size: "clamp(2.75rem, 1.6rem + 4.6vw, 4.5rem)",
    lineHeight: "1.25",
    weight: 800,
    letterSpacing: "-0.02em",
  },
  "display-lg": {
    size: "clamp(2.375rem, 1.5rem + 3.5vw, 3.75rem)",
    lineHeight: "1.2",
    weight: 800,
    letterSpacing: "-0.02em",
  },
  "display-md": {
    size: "clamp(2rem, 1.4rem + 2.4vw, 3rem)",
    lineHeight: "1.25",
    weight: 700,
    letterSpacing: "-0.02em",
  },
  "display-sm": {
    size: "clamp(1.75rem, 1.35rem + 1.6vw, 2.25rem)",
    lineHeight: "1.22",
    weight: 700,
    letterSpacing: "-0.01em",
  },
  h1: { size: "clamp(1.625rem, 1.4rem + 0.9vw, 2rem)", lineHeight: "1.25", weight: 700 },
  h2: { size: "1.5rem", lineHeight: "1.333", weight: 600 },
  h3: { size: "1.25rem", lineHeight: "1.4", weight: 600 },
  h4: { size: "1.125rem", lineHeight: "1.556", weight: 600 },
  h5: { size: "1rem", lineHeight: "1.5", weight: 600 },
  h6: { size: "0.875rem", lineHeight: "1.429", weight: 600 },
  "body-xl": { size: "1.25rem", lineHeight: "1.5", weight: 400 },
  "body-lg": { size: "1.125rem", lineHeight: "1.556", weight: 400 },
  "body-md": { size: "1rem", lineHeight: "1.5", weight: 400 },
  "body-sm": { size: "0.875rem", lineHeight: "1.429", weight: 400 },
  "body-xs": { size: "0.75rem", lineHeight: "1.5", weight: 400 },
  "label-lg": { size: "0.875rem", lineHeight: "1.429", weight: 500 },
  "label-md": { size: "0.75rem", lineHeight: "1.333", weight: 500 },
  "label-sm": { size: "0.6875rem", lineHeight: "1.455", weight: 500 },
  "code-lg": { size: "0.875rem", lineHeight: "1.429", weight: 400, family: "mono" },
  "code-md": { size: "0.8125rem", lineHeight: "1.385", weight: 400, family: "mono" },
  "code-sm": { size: "0.75rem", lineHeight: "1.333", weight: 400, family: "mono" },
} as const satisfies Record<string, TypeStyle>;

export type TypeScaleName = keyof typeof typeScale;
