/**
 * Typed client for employer job management (docs/package-5a/API_V1.md). The backend
 * scopes every call to the session's active organization and is the authority on
 * permissions; the `permissions` block only decides which buttons to show.
 */
import { api } from "@/lib/api/client";

export type JobStatus = "draft" | "published" | "closed";
export type EffectiveStatus = JobStatus | "expired";

export interface UserRef {
  readonly id: string;
  readonly full_name: string;
}

export interface JobFields {
  title: string;
  description: string;
  employment_type: string;
  workplace_type: string;
  location_city: string;
  location_country: string;
  salary_min: string | null;
  salary_max: string | null;
  salary_currency: string;
  salary_period: string;
  internal_reference: string;
  expires_at: string | null;
}

export interface EmployerJob extends JobFields {
  readonly id: string;
  readonly status: JobStatus;
  readonly effective_status: EffectiveStatus;
  readonly visible: boolean;
  readonly revision: number;
  readonly created_at: string;
  readonly updated_at: string;
  readonly published_at: string | null;
  readonly closed_at: string | null;
  readonly created_by: UserRef | null;
  readonly updated_by: UserRef | null;
  readonly published_by: UserRef | null;
  readonly closed_by: UserRef | null;
  readonly missing_for_publish: readonly string[];
  /** Package 6D: set while platform moderation holds the job; the reason is not shared
   * with employers (DEC-6D-8). */
  readonly moderation_hold: { readonly held: true; readonly held_at: string } | null;
}

export interface JobPermissions {
  readonly create: boolean;
  readonly edit_draft: boolean;
  readonly edit_published: boolean;
  readonly publish: boolean;
  readonly close: boolean;
  /** Package 5C: owners and admins only until job assignments exist (DEC-5C-1);
   * false while the organization is not verified (Package 6A). */
  readonly view_applicants: boolean;
  /** Package 6A: an owner or admin whose organization is not verified. */
  readonly applicant_review_paused: boolean;
}

export interface JobsContext {
  readonly organization: {
    readonly id: string;
    readonly name: string;
    readonly slug: string;
    readonly verification_status: "unverified" | "verified";
    readonly verified_at: string | null;
  };
  readonly role: string;
  readonly permissions: JobPermissions;
  readonly jobs: readonly EmployerJob[];
}

export interface CodeOption {
  readonly code: string;
  readonly name: string;
}

export interface JobOptions {
  readonly countries: readonly CodeOption[];
  readonly currencies: readonly CodeOption[];
}

export const jobsApi = {
  list: () => api.get<JobsContext>("/organization/jobs"),
  options: () => api.get<JobOptions>("/organization/jobs/options"),
  create: (fields: Partial<JobFields>) => api.post<EmployerJob>("/organization/jobs", fields),
  get: (id: string) => api.get<EmployerJob>(`/organization/jobs/${id}`),
  update: (id: string, revision: number, fields: Partial<JobFields>) =>
    api.patch<EmployerJob>(`/organization/jobs/${id}`, { revision, ...fields }),
  publish: (id: string, revision: number) =>
    api.post<EmployerJob>(`/organization/jobs/${id}/publish`, { revision }),
  close: (id: string, revision: number) =>
    api.post<EmployerJob>(`/organization/jobs/${id}/close`, { revision }),
};

export const FIELD_LABEL: Record<string, string> = {
  title: "Job title",
  description: "Description",
  employment_type: "Employment type",
  workplace_type: "Workplace type",
  location_city: "City",
  location_country: "Country",
  salary_min: "Minimum salary",
  salary_max: "Maximum salary",
  salary_currency: "Currency",
  salary_period: "Salary period",
  internal_reference: "Internal reference",
  expires_at: "Closing date",
};

export const STATUS_LABEL: Record<EffectiveStatus, string> = {
  draft: "Draft",
  published: "Published",
  expired: "Expired",
  closed: "Closed",
};
