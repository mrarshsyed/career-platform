/**
 * Typed client for published jobs (docs/package-5a/API_V1.md, `/jobs`). The backend
 * returns only visible jobs; anything else is `404`, the same as an unknown ID.
 * Package 5B adds the caller's comparison and application status to each job
 * (docs/package-5b/API_V1.md).
 */
import { api } from "@/lib/api/client";
import type { ApplicationStatus } from "@/lib/applications/types";

export interface PublicJob {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly employment_type: string;
  readonly workplace_type: string;
  readonly location: { readonly city: string; readonly country: string };
  readonly salary: {
    readonly min: string;
    readonly max: string | null;
    readonly currency: string;
    readonly period: string;
  } | null;
  readonly organization: { readonly name: string };
  readonly published_at: string;
  readonly expires_at: string;
}

export type FactValue = string | number | boolean | null | readonly string[];

export interface ComparisonFact {
  readonly field: string;
  readonly label: string;
  readonly value: FactValue;
}

/** One stated job condition set against the candidate's saved facts (`comparison-v1`). */
export interface ComparisonAspect {
  readonly aspect: string;
  readonly status: string;
  readonly job_value: unknown;
  readonly facts: readonly ComparisonFact[];
  readonly text: string;
}

export interface Comparison {
  readonly rules: string;
  readonly aspects: readonly ComparisonAspect[];
  readonly missing_information: readonly {
    readonly field: string;
    readonly text: string;
    readonly href: string;
  }[];
}

export interface ApplicationRef {
  readonly id: string;
  /** Any application status (Package 5C added the employer's review steps). */
  readonly status: ApplicationStatus;
}

/** A visible job as a signed-in candidate receives it. */
export interface CandidateJob extends PublicJob {
  readonly comparison: Comparison;
  readonly application: ApplicationRef | null;
}

export interface JobPage {
  readonly jobs: readonly CandidateJob[];
  readonly page: number;
  readonly page_size: number;
  readonly has_next: boolean;
}

export const publicJobsApi = {
  list: (page = 1) => api.get<JobPage>(`/jobs?page=${String(page)}`),
  get: (id: string) => api.get<CandidateJob>(`/jobs/${id}`),
};
