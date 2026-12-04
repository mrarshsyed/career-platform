/**
 * Layer 1 — primitive tokens (D-019).
 *
 * Raw, context-free values. Components never use primitives directly; they use
 * semantic, component or experience tokens. Brand palettes come from the brand
 * configuration so a brand change happens in one place (D-012).
 *
 * Source: design-reference/src/styles/design-tokens.css (the values that actually
 * render in the reference). Steps marked "added" do not exist in the reference;
 * they reuse the matching Tailwind CSS palette values and are needed for dark
 * surfaces and accessible text. See docs/DESIGN_SYSTEM.md.
 */
import { brandColors, type ColorScale } from "../../config/brand.ts";

/** Neutral: warm gray (Tailwind "stone"), as in the reference. */
const neutral = {
  "0": "#ffffff",
  "50": "#fafaf9",
  "100": "#f5f5f4",
  "200": "#e7e5e4",
  "300": "#d6d3d1",
  "400": "#a8a29e",
  "500": "#78716c",
  "600": "#57534e",
  "700": "#44403c",
  "800": "#292524",
  "900": "#1c1917",
  "950": "#0c0a09",
} as const satisfies ColorScale;

/** Success: green. Reference steps 50, 100, 500, 600, 700; others added. */
const success = {
  "50": "#f0fdf4",
  "100": "#dcfce7",
  "200": "#bbf7d0",
  "300": "#86efac",
  "400": "#4ade80",
  "500": "#22c55e",
  "600": "#16a34a",
  "700": "#15803d",
  "800": "#166534",
  "900": "#14532d",
  "950": "#052e16",
} as const satisfies ColorScale;

/** Warning: amber. Reference steps 50, 100, 500, 600, 700; others added. */
const warning = {
  "50": "#fffbeb",
  "100": "#fef3c7",
  "200": "#fde68a",
  "300": "#fcd34d",
  "400": "#fbbf24",
  "500": "#f59e0b",
  "600": "#d97706",
  "700": "#b45309",
  "800": "#92400e",
  "900": "#78350f",
  "950": "#451a03",
} as const satisfies ColorScale;

/** Error: red. Reference steps 50, 100, 500, 600, 700; others added. */
const error = {
  "50": "#fef2f2",
  "100": "#fee2e2",
  "200": "#fecaca",
  "300": "#fca5a5",
  "400": "#f87171",
  "500": "#ef4444",
  "600": "#dc2626",
  "700": "#b91c1c",
  "800": "#991b1b",
  "900": "#7f1d1d",
  "950": "#450a0a",
} as const satisfies ColorScale;

/** Info: blue. Reference steps 50, 100, 500, 600; others added. */
const info = {
  "50": "#eff6ff",
  "100": "#dbeafe",
  "200": "#bfdbfe",
  "300": "#93c5fd",
  "400": "#60a5fa",
  "500": "#3b82f6",
  "600": "#2563eb",
  "700": "#1d4ed8",
  "800": "#1e40af",
  "900": "#1e3a8a",
  "950": "#172554",
} as const satisfies ColorScale;

export const palettes = {
  primary: brandColors.primary,
  secondary: brandColors.secondary,
  ai: brandColors.ai,
  neutral,
  success,
  warning,
  error,
  info,
} as const;

export type PaletteName = keyof typeof palettes;
export type ColorRef = {
  [P in PaletteName]: `${P}-${Extract<keyof (typeof palettes)[P], string>}`;
}[PaletteName];

/** Border radius. Reference values (they override Tailwind's defaults there too). */
export const radius = {
  none: "0px",
  xs: "4px",
  sm: "6px",
  md: "8px",
  lg: "12px",
  xl: "16px",
  "2xl": "20px",
  "3xl": "24px",
  full: "9999px",
} as const;

/** Elevation. Reference values; `primary` and `ai` are colored brand shadows. */
export const shadow = {
  xs: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
  sm: "0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)",
  md: "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
  lg: "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
  xl: "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)",
  "2xl": "0 25px 50px -12px rgb(0 0 0 / 0.25)",
  primary: "0 8px 16px -4px rgb(99 102 241 / 0.2)",
  ai: "0 8px 16px -4px rgb(6 182 212 / 0.2)",
} as const;

/** Durations in milliseconds. 150/200/300 from the reference; others for loops and pages. */
export const duration = {
  instant: 0,
  fast: 150,
  base: 200,
  slow: 300,
  slower: 500,
  loop: 1500,
} as const;

/** Easing curves (reference: ease-in-out, ease-out, ease-in). */
export const easing = {
  standard: "cubic-bezier(0.4, 0, 0.2, 1)",
  enter: "cubic-bezier(0, 0, 0.2, 1)",
  exit: "cubic-bezier(0.4, 0, 1, 1)",
  linear: "linear",
} as const;

/** Breakpoints (reference values equal Tailwind's defaults, so they are not redefined in CSS). */
export const breakpoints = {
  sm: "640px",
  md: "768px",
  lg: "1024px",
  xl: "1280px",
  "2xl": "1536px",
} as const;

export function resolveColor(ref: ColorRef): `#${string}` {
  const index = ref.lastIndexOf("-");
  const palette = ref.slice(0, index) as PaletteName;
  const step = ref.slice(index + 1);
  const value = (palettes[palette] as ColorScale)[step];
  if (value === undefined) {
    throw new Error(`Unknown color token "${ref}"`);
  }
  return value;
}
