/**
 * Layer 4 — experience tokens (D-019): density (D-015), motion (D-016),
 * AI visual language (D-017) and experience contexts.
 *
 * Experience tokens adapt the semantic and component layers to a context
 * (who is using the product, how dense the screen is, whether motion is wanted).
 */
import { duration, easing, type ColorRef } from "./primitives.ts";
import type { ThemeName } from "./semantic.ts";

/* ------------------------------------------------------------------ Density */

export const densities = ["comfortable", "standard", "compact"] as const;
export type Density = (typeof densities)[number];

export interface DensityScale {
  readonly label: string;
  readonly description: string;
  /** Height of buttons, inputs and selects (rem). */
  readonly controlHeight: number;
  readonly controlPaddingX: number;
  readonly controlFontSize: number;
  /** Gap between related elements. */
  readonly gap: number;
  /** Gap between sections or cards. */
  readonly sectionGap: number;
  readonly cardPadding: number;
  /** Table and list row height. */
  readonly rowHeight: number;
}

export const densityScales: Record<Density, DensityScale> = {
  comfortable: {
    label: "Comfortable",
    description: "Candidate default: generous spacing for focused, guided work.",
    controlHeight: 2.75,
    controlPaddingX: 1.125,
    controlFontSize: 1,
    gap: 1,
    sectionGap: 2,
    cardPadding: 1.5,
    rowHeight: 3.5,
  },
  standard: {
    label: "Standard",
    description: "Employer default: balanced for repeated daily workflows.",
    controlHeight: 2.5,
    controlPaddingX: 1,
    controlFontSize: 0.875,
    gap: 0.75,
    sectionGap: 1.5,
    cardPadding: 1.25,
    rowHeight: 3,
  },
  compact: {
    label: "Compact",
    description: "Super Admin default: information-dense operational screens.",
    controlHeight: 2,
    controlPaddingX: 0.75,
    controlFontSize: 0.8125,
    gap: 0.5,
    sectionGap: 1,
    cardPadding: 1,
    rowHeight: 2.25,
  },
};

/**
 * Minimum interaction target sizes (rem). Fine pointers: WCAG 2.2 SC 2.5.8 (24 px).
 * Coarse (touch) pointers: 44 px, the SC 2.5.5 enhanced size, applied at every density.
 */
export const targetSize = { fine: 1.5, coarse: 2.75 } as const;

/* ------------------------------------------------------------------ Motion */

export const motionPreferences = ["system", "reduce"] as const;
export type MotionPreference = (typeof motionPreferences)[number];

export interface MotionContext {
  readonly label: string;
  readonly duration: keyof typeof duration;
  readonly easing: keyof typeof easing;
  readonly guidance: string;
}

/** Context-specific motion. Animate `transform` and `opacity` only. */
export const motionContexts = {
  hover: {
    label: "Hover and press feedback",
    duration: "fast",
    easing: "standard",
    guidance: "Color, shadow and small transforms on pointer interaction.",
  },
  feedback: {
    label: "State feedback",
    duration: "base",
    easing: "standard",
    guidance: "Toggles, checkboxes, validation messages.",
  },
  "overlay-enter": {
    label: "Overlay enter",
    duration: "base",
    easing: "enter",
    guidance: "Dropdowns, popovers, dialogs and sheets appearing.",
  },
  "overlay-exit": {
    label: "Overlay exit",
    duration: "fast",
    easing: "exit",
    guidance: "Exits are shorter than entrances.",
  },
  page: {
    label: "Page and layout",
    duration: "slow",
    easing: "standard",
    guidance: "Route-level transitions and large layout changes. Use sparingly.",
  },
  "ai-processing": {
    label: "AI processing",
    duration: "loop",
    easing: "linear",
    guidance:
      "Looping indicator for work in progress. Replaced by a static label when motion is reduced.",
  },
} as const satisfies Record<string, MotionContext>;

export type MotionContextName = keyof typeof motionContexts;

/* -------------------------------------------------------- AI visual language */

export const aiStates = [
  "generated",
  "inferred",
  "verified",
  "uncertain",
  "recommendation",
  "processing",
  "human-review",
] as const;
export type AiState = (typeof aiStates)[number];

export interface AiStateStyle {
  readonly label: string;
  readonly meaning: string;
  readonly usage: string;
  /** Border style carries meaning in addition to color (WCAG 1.4.1). */
  readonly borderStyle: "solid" | "dashed" | "dotted" | "double";
  readonly colors: Readonly<
    Record<
      ThemeName,
      { surface: ColorRef; border: ColorRef; foreground: ColorRef; accent: ColorRef }
    >
  >;
}

/**
 * Every AI state is shown with a text label and an icon as well as color and
 * border style, so meaning never depends on color alone. Never display invented
 * confidence values: show "uncertain" or "insufficient evidence" instead.
 */
export const aiStateStyles: Record<AiState, AiStateStyle> = {
  generated: {
    label: "AI-generated",
    meaning: "Content produced by an AI model.",
    usage: "Summaries, drafts and insights written by AI. Always editable or dismissible.",
    borderStyle: "solid",
    colors: {
      light: { surface: "ai-50", border: "ai-200", foreground: "ai-800", accent: "ai-700" },
      dark: { surface: "ai-950", border: "ai-800", foreground: "ai-200", accent: "ai-400" },
    },
  },
  inferred: {
    label: "Inferred",
    meaning: "Derived from other data, not stated by the person or a source.",
    usage: "Skills or preferences deduced from a profile. Invite confirmation.",
    borderStyle: "dashed",
    colors: {
      light: {
        surface: "secondary-50",
        border: "secondary-300",
        foreground: "secondary-800",
        accent: "secondary-700",
      },
      dark: {
        surface: "secondary-950",
        border: "secondary-700",
        foreground: "secondary-200",
        accent: "secondary-300",
      },
    },
  },
  verified: {
    label: "Verified evidence",
    meaning: "Backed by a checked source such as a credential or assessment.",
    usage: "Only when verification actually happened. Name the source.",
    borderStyle: "solid",
    colors: {
      light: {
        surface: "success-50",
        border: "success-300",
        foreground: "success-800",
        accent: "success-700",
      },
      dark: {
        surface: "success-950",
        border: "success-800",
        foreground: "success-200",
        accent: "success-400",
      },
    },
  },
  uncertain: {
    label: "Uncertain",
    meaning: "Evidence is missing, weak or conflicting.",
    usage: "Say what is missing. Do not show a numeric confidence that was not measured.",
    borderStyle: "dotted",
    colors: {
      light: {
        surface: "warning-50",
        border: "warning-400",
        foreground: "warning-800",
        accent: "warning-700",
      },
      dark: {
        surface: "warning-950",
        border: "warning-700",
        foreground: "warning-200",
        accent: "warning-400",
      },
    },
  },
  recommendation: {
    label: "Recommendation",
    meaning: "A suggested next action. The person decides.",
    usage: "Suggested roles, skills or steps, with the reason shown.",
    borderStyle: "solid",
    colors: {
      light: {
        surface: "primary-50",
        border: "primary-200",
        foreground: "primary-800",
        accent: "primary-700",
      },
      dark: {
        surface: "primary-950",
        border: "primary-800",
        foreground: "primary-200",
        accent: "primary-300",
      },
    },
  },
  processing: {
    label: "Processing",
    meaning: "Work is in progress and no result exists yet.",
    usage: "Never show placeholder results while processing.",
    borderStyle: "dashed",
    colors: {
      light: {
        surface: "neutral-50",
        border: "neutral-300",
        foreground: "neutral-700",
        accent: "neutral-600",
      },
      dark: {
        surface: "neutral-900",
        border: "neutral-700",
        foreground: "neutral-200",
        accent: "neutral-400",
      },
    },
  },
  "human-review": {
    label: "Human oversight",
    meaning: "A person reviews or has reviewed this before it takes effect.",
    usage: "Decisions that affect someone, such as screening, always offer human review.",
    borderStyle: "double",
    colors: {
      light: { surface: "info-50", border: "info-300", foreground: "info-800", accent: "info-700" },
      dark: { surface: "info-950", border: "info-700", foreground: "info-200", accent: "info-300" },
    },
  },
};

/* ------------------------------------------------------- Experience contexts */

export const experiences = {
  candidate: { label: "Candidate", density: "comfortable" },
  employer: { label: "Employer", density: "standard" },
  admin: { label: "Super Admin", density: "compact" },
} as const satisfies Record<string, { label: string; density: Density }>;

export type Experience = keyof typeof experiences;

/** Density applied when nothing is set (largest targets, candidate default). */
export const defaultDensity: Density = "comfortable";
