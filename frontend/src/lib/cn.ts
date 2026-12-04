/**
 * Joins class names, skipping falsy values. A deliberately tiny helper: no
 * class-merging dependency is approved, so components avoid conflicting
 * utilities instead of relying on a merge step.
 */
export function cn(...classes: ReadonlyArray<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
