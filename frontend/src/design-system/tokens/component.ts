/**
 * Layer 3 — component tokens (D-019).
 *
 * Shared decisions for component families, expressed as references to semantic,
 * primitive or experience tokens (CSS custom properties). Milestone 1.4 components
 * consume these instead of hardcoding values. Values are CSS expressions.
 */
export const componentTokens = {
  "focus-ring-width": "2px",
  "focus-ring-offset": "2px",
  "focus-ring-color": "var(--color-ring)",
  // Never below the minimum target size for the current pointer type.
  "control-height": "max(var(--density-control-height), var(--target-min))",
  "control-padding-x": "var(--density-control-padding-x)",
  "control-font-size": "var(--density-control-font-size)",
  "control-radius": "var(--radius-md)",
  "control-border": "var(--color-input)",
  "control-min-target": "var(--target-min)",
  "button-primary-background": "var(--color-primary)",
  "button-primary-background-hover": "var(--color-primary-hover)",
  "button-primary-foreground": "var(--color-primary-foreground)",
  "card-background": "var(--color-card)",
  "card-foreground": "var(--color-card-foreground)",
  "card-border": "var(--color-border)",
  "card-radius": "var(--radius-lg)",
  "card-padding": "var(--density-card-padding)",
  "card-shadow": "var(--shadow-sm)",
  "badge-radius": "var(--radius-full)",
  "overlay-backdrop": "rgb(0 0 0 / 0.4)",
  "ai-gradient": "linear-gradient(135deg, var(--color-ai-500), var(--color-secondary-500))",
  "brand-gradient": "linear-gradient(135deg, var(--brand-gradient-from), var(--brand-gradient-to))",
} as const;

export type ComponentToken = keyof typeof componentTokens;
