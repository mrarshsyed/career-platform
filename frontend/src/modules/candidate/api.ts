/**
 * Typed client for the candidate profile and onboarding API
 * (docs/package-3/API_V1.md). Every route is under `/me/`: the backend takes the
 * owner from the session, never from the request.
 */
import { api } from "@/lib/api/client";

export type Source = "manual" | "cv";
export type CareerStage = "graduate" | "experienced" | "career_changer" | "returner";
export type OnboardingPath = "cv" | "manual";
export type OnboardingState = "not_started" | "in_progress" | "completed";

interface EntryBase {
  readonly id: string;
  readonly source: Source;
  readonly source_document: string | null;
  readonly created_at: string;
  readonly updated_at: string;
}

export interface ExperienceEntry extends EntryBase {
  readonly title: string;
  readonly company: string;
  readonly location: string;
  readonly start_month: string;
  readonly end_month: string | null;
  readonly is_current: boolean;
  readonly description: string;
  readonly position: number;
}

export interface EducationEntry extends EntryBase {
  readonly institution: string;
  readonly qualification: string;
  readonly field_of_study: string;
  readonly start_month: string | null;
  readonly end_month: string | null;
  readonly description: string;
  readonly position: number;
}

export interface SkillEntry extends EntryBase {
  readonly name: string;
  readonly proficiency: string;
}

export type LanguageEntry = SkillEntry;

export interface CertificationEntry extends EntryBase {
  readonly name: string;
  readonly issuer: string;
  readonly issued_month: string | null;
  readonly expires_month: string | null;
}

export interface StrengthItem {
  readonly key: string;
  readonly met: boolean;
  readonly step: string;
}

export interface Strength {
  readonly version: string;
  readonly score: number;
  readonly required: readonly StrengthItem[];
  readonly recommended: readonly StrengthItem[];
  readonly missing_required: readonly string[];
  readonly blocking: readonly string[];
}

export interface ProfileFields {
  readonly full_name: string;
  readonly headline: string;
  readonly city: string;
  readonly country: string;
  readonly phone: string;
  readonly career_stage: CareerStage | "";
  readonly summary: string;
  readonly job_search_status: string;
  readonly desired_roles: readonly string[];
  readonly preferred_locations: readonly string[];
  readonly work_arrangements: readonly string[];
  readonly employment_types: readonly string[];
  readonly salary_min: string | null;
  readonly salary_currency: string;
  readonly salary_period: string;
  readonly notice_period: string;
  readonly willing_to_relocate: boolean | null;
  readonly career_direction: string;
  readonly target_role: string;
}

export interface Profile extends ProfileFields {
  readonly id: string;
  readonly revision: number;
  readonly experience: readonly ExperienceEntry[];
  readonly education: readonly EducationEntry[];
  readonly skills: readonly SkillEntry[];
  readonly languages: readonly LanguageEntry[];
  readonly certifications: readonly CertificationEntry[];
  readonly updated_at: string;
  readonly strength: Strength;
}

export interface Onboarding {
  readonly state: OnboardingState;
  readonly path: OnboardingPath | null;
  readonly current_step: string;
  readonly completed_steps: readonly string[];
  readonly steps: readonly string[];
  readonly started_at: string | null;
  readonly completed_at: string | null;
  readonly strength: Strength;
}

export interface CodeOption {
  readonly code: string;
  readonly name: string;
}

export interface ProfileOptions {
  readonly countries: readonly CodeOption[];
  readonly currencies: readonly CodeOption[];
}

export type SectionName = "experience" | "education" | "skills" | "languages" | "certifications";

export interface EntryResponse<T> {
  readonly entry: T;
  readonly revision: number;
  readonly strength: Strength;
}

export const candidateApi = {
  profile: () => api.get<Profile>("/me/profile"),
  options: () => api.get<ProfileOptions>("/me/profile/options"),
  updateProfile: (revision: number, values: Partial<ProfileFields>) =>
    api.patch<Profile>("/me/profile", { revision, ...values }),
  addEntry: <T>(section: SectionName, values: Record<string, unknown>) =>
    api.post<EntryResponse<T>>(`/me/profile/${section}`, values),
  updateEntry: <T>(section: SectionName, id: string, values: Record<string, unknown>) =>
    api.patch<EntryResponse<T>>(`/me/profile/${section}/${id}`, values),
  deleteEntry: (section: SectionName, id: string) => api.delete(`/me/profile/${section}/${id}`),
  onboarding: () => api.get<Onboarding>("/me/onboarding"),
  saveProgress: (body: { path?: OnboardingPath; current_step: string; completed_step?: string }) =>
    api.put<Onboarding>("/me/onboarding", body),
  complete: () => api.post<Onboarding>("/me/onboarding/complete"),
};
