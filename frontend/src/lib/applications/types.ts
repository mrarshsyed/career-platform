/**
 * Application types shared by the candidate and employer areas (Packages 5B and 5C).
 * The snapshot is exactly what the candidate shared when applying; neither side can
 * change it.
 */

export interface SharedEntry {
  readonly [field: string]: string | boolean | null;
}

/** Exactly what an application shares (`application-snapshot-v1`). */
export interface SharedProfile {
  readonly version: number;
  readonly contact: {
    readonly full_name: string;
    readonly email: string;
    readonly phone: string;
    readonly city: string;
    readonly country: string;
  };
  readonly headline: string;
  readonly summary: string;
  readonly experience: readonly SharedEntry[];
  readonly education: readonly SharedEntry[];
  readonly skills: readonly SharedEntry[];
  readonly languages: readonly SharedEntry[];
  readonly certifications: readonly SharedEntry[];
  readonly cover_note: string;
}

export type ApplicationStatus =
  "submitted" | "in_review" | "shortlisted" | "rejected" | "withdrawn";

/** Statuses from which the candidate may withdraw and the employer may still act. */
export const ACTIVE_STATUSES: readonly ApplicationStatus[] = [
  "submitted",
  "in_review",
  "shortlisted",
];

export function isActive(status: ApplicationStatus): boolean {
  return ACTIVE_STATUSES.includes(status);
}
