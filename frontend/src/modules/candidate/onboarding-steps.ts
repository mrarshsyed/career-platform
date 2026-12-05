/**
 * The onboarding step machine (docs/package-3/ONBOARDING.md). The server is the
 * source of truth for the path and the current step; these helpers only decide
 * labels and where "Back" and "Continue" go.
 */
import type { OnboardingPath } from "./api";

export const CHOOSE_PATH = "choose_path";

const MANUAL = [
  "personal",
  "experience",
  "education",
  "skills",
  "languages",
  "preferences",
  "direction",
  "review",
] as const;

export const STEPS: Record<OnboardingPath, readonly string[]> = {
  manual: MANUAL,
  cv: ["upload", "review_extraction", ...MANUAL],
};

export const STEP_LABELS: Record<string, string> = {
  choose_path: "Get started",
  upload: "Upload your CV",
  review_extraction: "Check extracted details",
  personal: "Personal details",
  experience: "Experience",
  education: "Education",
  skills: "Skills",
  languages: "Languages and certifications",
  preferences: "Job preferences",
  direction: "Career direction",
  review: "Review",
};

export function stepsFor(path: OnboardingPath | null): readonly string[] {
  return path ? [CHOOSE_PATH, ...STEPS[path]] : [CHOOSE_PATH];
}

/** The step to show: the saved one when it belongs to the path, otherwise the path's first. */
export function resumeStep(path: OnboardingPath | null, saved: string): string {
  const steps = stepsFor(path);
  return steps.includes(saved) ? saved : (steps[1] ?? CHOOSE_PATH);
}

export function nextStep(path: OnboardingPath | null, step: string): string | null {
  const steps = stepsFor(path);
  const index = steps.indexOf(step);
  return index >= 0 && index < steps.length - 1 ? (steps[index + 1] ?? null) : null;
}

export function previousStep(path: OnboardingPath | null, step: string): string | null {
  const steps = stepsFor(path);
  const index = steps.indexOf(step);
  return index > 0 ? (steps[index - 1] ?? null) : null;
}

/** 1-based position among the path's steps, excluding the path choice. */
export function progressOf(
  path: OnboardingPath | null,
  step: string,
): { index: number; total: number } {
  if (!path) return { index: 0, total: 0 };
  const steps = STEPS[path];
  return { index: steps.indexOf(step) + 1, total: steps.length };
}
