/**
 * Labels for profile strength items. The API sends keys only
 * (docs/package-3/ONBOARDING.md); presentation text lives here.
 */
import type { Strength } from "./api";

export const STRENGTH_LABELS: Record<string, string> = {
  full_name: "Your full name",
  location: "City and country",
  career_stage: "Career stage",
  headline: "Professional headline",
  summary: "Professional summary",
  experience: "At least one role",
  education: "At least one qualification",
  skills: "At least one skill",
  skills_five: "Five or more skills",
  languages: "At least one language",
  preferences: "A desired role and a work arrangement",
  target_role: "Target role",
  career_direction: "Career direction",
  cv: "A CV (upload one, or generate one from your profile)",
};

export function strengthLabel(key: string): string {
  return STRENGTH_LABELS[key] ?? key;
}

export type StrengthBand = "getting_started" | "developing" | "strong" | "complete";

export function strengthBand(score: number): StrengthBand {
  if (score >= 100) return "complete";
  if (score >= 70) return "strong";
  if (score >= 40) return "developing";
  return "getting_started";
}

export const BAND_LABELS: Record<StrengthBand, string> = {
  getting_started: "Getting started",
  developing: "Developing",
  strong: "Strong",
  complete: "Complete",
};

/** Missing required items that block finishing onboarding, with labels. */
export function blockingItems(strength: Strength): { key: string; label: string; step: string }[] {
  return strength.required
    .filter((item) => strength.blocking.includes(item.key))
    .map((item) => ({ key: item.key, label: strengthLabel(item.key), step: item.step }));
}
