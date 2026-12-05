/**
 * Typed client for published jobs (docs/package-5a/API_V1.md, `/jobs`). The backend
 * returns only visible jobs; anything else is `404`, the same as an unknown ID.
 */
import { api } from "@/lib/api/client";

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

export interface JobPage {
  readonly jobs: readonly PublicJob[];
  readonly page: number;
  readonly page_size: number;
  readonly has_next: boolean;
}

export const publicJobsApi = {
  list: (page = 1) => api.get<JobPage>(`/jobs?page=${String(page)}`),
  get: (id: string) => api.get<PublicJob>(`/jobs/${id}`),
};
