/**
 * Typed client for the employer applicant pipeline (docs/package-5c/API_V1.md). The
 * backend scopes every call to a job of the active organization and allows owners and
 * admins only; an application outside that scope is `404`.
 */
import { api } from "@/lib/api/client";
import type { ApplicationStatus, SharedProfile } from "@/lib/applications/types";
import type { EffectiveStatus, JobStatus } from "./jobs-api";

export type EmployerTransition = "in_review" | "shortlisted" | "rejected";

export interface ApplicantJob {
  readonly id: string;
  readonly title: string;
  readonly status: JobStatus;
  readonly effective_status: EffectiveStatus;
}

export interface ApplicantSummary {
  readonly id: string;
  readonly status: ApplicationStatus;
  /** Sent back with a status change; a different value is refused as stale. */
  readonly revision: number;
  readonly submitted_at: string;
  readonly withdrawn_at: string | null;
  readonly status_changed_at: string;
  readonly candidate: { readonly full_name: string; readonly headline: string };
}

export interface ApplicantNote {
  readonly id: string;
  readonly body: string;
  readonly author: { readonly id: string; readonly full_name: string };
  readonly created_at: string;
}

export interface Applicant extends ApplicantSummary {
  readonly job: ApplicantJob;
  /** Exactly the snapshot the candidate submitted. */
  readonly shared: SharedProfile;
  readonly allowed_transitions: readonly EmployerTransition[];
  /**
   * Internal to the organization; never shown to the candidate. The newest
   * `NOTES_SHOWN` notes, oldest to newest.
   */
  readonly notes: readonly ApplicantNote[];
  /** How many older notes were left out of `notes`. */
  readonly older_notes_omitted: number;
}

export const NOTE_MAX = 2000;
export const NOTES_SHOWN = 200;

function base(jobId: string, applicationId: string) {
  return `/organization/jobs/${jobId}/applications/${applicationId}`;
}

export const applicantsApi = {
  list: (jobId: string) =>
    api.get<{ job: ApplicantJob; applications: readonly ApplicantSummary[] }>(
      `/organization/jobs/${jobId}/applications`,
    ),
  get: (jobId: string, applicationId: string) => api.get<Applicant>(base(jobId, applicationId)),
  changeStatus: (
    jobId: string,
    applicationId: string,
    status: EmployerTransition,
    revision: number,
  ) => api.post<Applicant>(`${base(jobId, applicationId)}/status`, { status, revision }),
  addNote: (jobId: string, applicationId: string, body: string) =>
    api.post<Applicant>(`${base(jobId, applicationId)}/notes`, { body }),
};

/** Button labels for the employer's next steps. */
export const TRANSITION_LABEL: Record<EmployerTransition, string> = {
  in_review: "Start review",
  shortlisted: "Shortlist",
  rejected: "Reject",
};
