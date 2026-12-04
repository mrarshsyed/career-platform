/**
 * Layer 2 — semantic tokens (D-019) and themes (D-013).
 *
 * Each theme maps the same set of roles to primitive colors. Role names follow
 * shadcn/ui conventions (D-003) where one exists, so Milestone 1.4 components can
 * use them unchanged, plus status and text roles the reference needs.
 *
 * Add a theme (for example a future high-contrast or enterprise theme) by adding an
 * entry to `themes`: the type system requires every role, the generator emits a
 * `[data-theme="<name>"]` block, and the contrast tests cover it automatically.
 */
import type { ColorRef } from "./primitives.ts";

export const semanticColorRoles = [
  "background",
  "foreground",
  // Page canvas behind cards in application shells, and alternating landing sections.
  "canvas",
  "canvas-alternate",
  "card",
  "card-foreground",
  "popover",
  "popover-foreground",
  "muted",
  "muted-foreground",
  "subtle-foreground",
  "primary",
  "primary-hover",
  "primary-foreground",
  // Brand-tinted selection surfaces (active navigation), mirroring the status roles.
  "primary-surface",
  "primary-surface-foreground",
  "primary-border",
  // Brand-coloured emphasis text on the page (section eyebrows).
  "emphasis-foreground",
  // Text and icons on brand gradients (logo mark, avatar, landing tiles).
  "brand-foreground",
  "secondary",
  "secondary-foreground",
  "accent",
  "accent-foreground",
  "destructive",
  "destructive-foreground",
  "border",
  "input",
  "ring",
  "link",
  "success",
  "success-foreground",
  "success-surface",
  "success-surface-foreground",
  "success-border",
  "warning",
  "warning-foreground",
  "warning-surface",
  "warning-surface-foreground",
  "warning-border",
  "error",
  "error-foreground",
  "error-surface",
  "error-surface-foreground",
  "error-border",
  "info",
  "info-foreground",
  "info-surface",
  "info-surface-foreground",
  "info-border",
] as const;

export type SemanticColorRole = (typeof semanticColorRoles)[number];
export type ThemeColors = Readonly<Record<SemanticColorRole, ColorRef>>;

export interface ThemeDefinition {
  readonly label: string;
  /** Value for the CSS `color-scheme` property (native controls, scrollbars). */
  readonly colorScheme: "light" | "dark";
  readonly colors: ThemeColors;
}

const light: ThemeDefinition = {
  label: "Light",
  colorScheme: "light",
  colors: {
    background: "neutral-0",
    foreground: "neutral-900",
    canvas: "neutral-50",
    "canvas-alternate": "neutral-50",
    card: "neutral-0",
    "card-foreground": "neutral-900",
    popover: "neutral-0",
    "popover-foreground": "neutral-900",
    muted: "neutral-100",
    "muted-foreground": "neutral-600",
    "subtle-foreground": "neutral-500",
    primary: "primary-600",
    "primary-hover": "primary-700",
    "primary-foreground": "neutral-0",
    "primary-surface": "primary-50",
    "primary-surface-foreground": "primary-700",
    "primary-border": "primary-200",
    "emphasis-foreground": "primary-600",
    "brand-foreground": "neutral-0",
    secondary: "neutral-100",
    "secondary-foreground": "neutral-900",
    accent: "neutral-100",
    "accent-foreground": "neutral-900",
    destructive: "error-600",
    "destructive-foreground": "neutral-0",
    border: "neutral-200",
    input: "neutral-500",
    ring: "primary-500",
    link: "primary-600",
    success: "success-700",
    "success-foreground": "neutral-0",
    "success-surface": "success-50",
    "success-surface-foreground": "success-800",
    "success-border": "success-200",
    warning: "warning-500",
    "warning-foreground": "neutral-950",
    "warning-surface": "warning-50",
    "warning-surface-foreground": "warning-800",
    "warning-border": "warning-300",
    error: "error-600",
    "error-foreground": "neutral-0",
    "error-surface": "error-50",
    "error-surface-foreground": "error-800",
    "error-border": "error-200",
    info: "info-600",
    "info-foreground": "neutral-0",
    "info-surface": "info-50",
    "info-surface-foreground": "info-800",
    "info-border": "info-200",
  },
};

/**
 * Dark theme. The reference only ships shadcn's grayscale dark defaults, so this
 * mapping is derived from the brand palettes (documented deviation, D-013).
 */
const dark: ThemeDefinition = {
  label: "Dark",
  colorScheme: "dark",
  colors: {
    background: "neutral-950",
    foreground: "neutral-50",
    canvas: "neutral-950",
    "canvas-alternate": "neutral-900",
    card: "neutral-900",
    "card-foreground": "neutral-50",
    popover: "neutral-900",
    "popover-foreground": "neutral-50",
    muted: "neutral-800",
    "muted-foreground": "neutral-300",
    "subtle-foreground": "neutral-400",
    primary: "primary-400",
    "primary-hover": "primary-300",
    "primary-foreground": "neutral-950",
    "primary-surface": "primary-950",
    "primary-surface-foreground": "primary-200",
    "primary-border": "primary-800",
    "emphasis-foreground": "primary-300",
    "brand-foreground": "neutral-0",
    secondary: "neutral-800",
    "secondary-foreground": "neutral-50",
    accent: "neutral-800",
    "accent-foreground": "neutral-50",
    destructive: "error-400",
    "destructive-foreground": "neutral-950",
    border: "neutral-800",
    input: "neutral-500",
    ring: "primary-400",
    link: "primary-300",
    success: "success-400",
    "success-foreground": "neutral-950",
    "success-surface": "success-950",
    "success-surface-foreground": "success-200",
    "success-border": "success-800",
    warning: "warning-400",
    "warning-foreground": "neutral-950",
    "warning-surface": "warning-950",
    "warning-surface-foreground": "warning-200",
    "warning-border": "warning-800",
    error: "error-400",
    "error-foreground": "neutral-950",
    "error-surface": "error-950",
    "error-surface-foreground": "error-200",
    "error-border": "error-800",
    info: "info-400",
    "info-foreground": "neutral-950",
    "info-surface": "info-950",
    "info-surface-foreground": "info-200",
    "info-border": "info-800",
  },
};

export const themes = { light, dark } as const satisfies Record<string, ThemeDefinition>;
export type ThemeName = keyof typeof themes;
export const themeNames = Object.keys(themes) as ThemeName[];
export const defaultTheme: ThemeName = "light";

export type ContrastLevel = "text" | "large-text" | "ui";
/** WCAG 2.2 AA minimum ratios: 1.4.3 (text, large text) and 1.4.11 (non-text UI). */
export const contrastMinimum: Record<ContrastLevel, number> = {
  text: 4.5,
  "large-text": 3,
  ui: 3,
};

/** Foreground/background pairs that must meet AA in every theme. */
export const contrastPairs: readonly {
  foreground: SemanticColorRole;
  background: SemanticColorRole;
  level: ContrastLevel;
}[] = [
  { foreground: "foreground", background: "background", level: "text" },
  { foreground: "card-foreground", background: "card", level: "text" },
  { foreground: "popover-foreground", background: "popover", level: "text" },
  { foreground: "muted-foreground", background: "background", level: "text" },
  { foreground: "muted-foreground", background: "muted", level: "text" },
  { foreground: "muted-foreground", background: "card", level: "text" },
  { foreground: "subtle-foreground", background: "background", level: "text" },
  { foreground: "subtle-foreground", background: "card", level: "text" },
  { foreground: "primary-foreground", background: "primary", level: "text" },
  { foreground: "primary-foreground", background: "primary-hover", level: "text" },
  { foreground: "secondary-foreground", background: "secondary", level: "text" },
  { foreground: "accent-foreground", background: "accent", level: "text" },
  { foreground: "destructive-foreground", background: "destructive", level: "text" },
  { foreground: "link", background: "background", level: "text" },
  { foreground: "link", background: "card", level: "text" },
  { foreground: "foreground", background: "canvas", level: "text" },
  { foreground: "muted-foreground", background: "canvas", level: "text" },
  { foreground: "foreground", background: "canvas-alternate", level: "text" },
  { foreground: "muted-foreground", background: "canvas-alternate", level: "text" },
  { foreground: "primary-surface-foreground", background: "primary-surface", level: "text" },
  { foreground: "primary-surface-foreground", background: "background", level: "text" },
  { foreground: "primary-surface-foreground", background: "canvas", level: "text" },
  { foreground: "emphasis-foreground", background: "background", level: "text" },
  { foreground: "emphasis-foreground", background: "canvas-alternate", level: "text" },
  { foreground: "primary", background: "background", level: "ui" },
  { foreground: "input", background: "background", level: "ui" },
  { foreground: "input", background: "card", level: "ui" },
  { foreground: "ring", background: "background", level: "ui" },
  { foreground: "ring", background: "card", level: "ui" },
  { foreground: "success-foreground", background: "success", level: "text" },
  { foreground: "success-surface-foreground", background: "success-surface", level: "text" },
  { foreground: "warning-foreground", background: "warning", level: "text" },
  { foreground: "warning-surface-foreground", background: "warning-surface", level: "text" },
  { foreground: "error-foreground", background: "error", level: "text" },
  { foreground: "error-surface-foreground", background: "error-surface", level: "text" },
  { foreground: "info-foreground", background: "info", level: "text" },
  { foreground: "info-surface-foreground", background: "info-surface", level: "text" },
];
