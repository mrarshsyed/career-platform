/**
 * Typed client for candidate applications (docs/package-5b/API_V1.md). Every route is
 * scoped to the signed-in candidate; another candidate's application is `404`.
 */
import { api, ApiError } from "@/lib/api/client";
import type { ApplicationRef, PublicJob } from "./jobs-api";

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

export interface ApplicationPreview {
  readonly job: PublicJob;
  /** The job revision shown; the submission is refused if the employer changes the job. */
  readonly job_revision: number;
  readonly profile_revision: number;
  readonly shared: SharedProfile;
  readonly missing: readonly string[];
  readonly existing_application: ApplicationRef | null;
}

export interface ApplicationSummary {
  readonly id: string;
  readonly status: "submitted" | "withdrawn";
  readonly submitted_at: string;
  readonly withdrawn_at: string | null;
  readonly profile_revision: number;
  /** The job as it was when the application was submitted. */
  readonly job: {
    readonly id: string;
    readonly title: string;
    readonly organization: { readonly name: string };
    readonly location: { readonly city: string; readonly country: string };
    readonly employment_type: string;
    readonly workplace_type: string;
  };
  /** Whether the job is still open to candidates now. */
  readonly job_available: boolean;
}

export interface Application extends ApplicationSummary {
  readonly shared: SharedProfile;
}

/** The profile and job revisions the candidate reviewed and confirmed. */
export interface ReviewedRevisions {
  readonly profileRevision: number;
  readonly jobRevision: number;
}

export const applicationsApi = {
  preview: (jobId: string) => api.get<ApplicationPreview>(`/jobs/${jobId}/application-preview`),
  submit: (jobId: string, reviewed: ReviewedRevisions, coverNote: string) =>
    api.post<Application>(`/jobs/${jobId}/applications`, {
      profile_revision: reviewed.profileRevision,
      job_revision: reviewed.jobRevision,
      confirm: true,
      cover_note: coverNote,
    }),
  list: () => api.get<{ applications: readonly ApplicationSummary[] }>("/me/applications"),
  get: (id: string) => api.get<Application>(`/me/applications/${id}`),
  withdraw: (id: string) => api.post<Application>(`/me/applications/${id}/withdraw`),
};

/** The existing application named by a `409 already_applied` response. */
export function existingApplicationId(error: unknown): string | null {
  if (!(error instanceof ApiError) || error.code !== "already_applied") return null;
  const id = (error.fields as Record<string, unknown>).application_id;
  return typeof id === "string" ? id : null;
}
