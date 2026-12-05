/**
 * Uploaded CVs and extraction drafts (docs/package-3/API_V1.md). The upload uses
 * XMLHttpRequest for progress and cancel; everything else goes through `api`.
 */
import { api, ApiError, type ApiErrorBody } from "@/lib/api/client";
import type { Profile } from "./api";

export type ScanState = "quarantined" | "scanning" | "clean" | "infected" | "scan_failed";
export type ExtractionState =
  "waiting_for_scan" | "pending" | "running" | "succeeded" | "failed" | "unavailable" | "blocked";

export interface CvDocument {
  readonly id: string;
  readonly original_name: string;
  readonly content_type: string;
  readonly size: number;
  readonly created_at: string;
  readonly scan_state: ScanState;
  readonly extraction: {
    readonly state: ExtractionState;
    readonly attempts: number;
    readonly max_attempts: number;
    readonly error_code: string | null;
    readonly retry_allowed: boolean;
  } | null;
  readonly draft: { readonly id: string; readonly state: DraftState } | null;
}

export type DraftState = "pending_review" | "confirmed" | "rejected";

export interface DraftItem {
  readonly item_id: string;
  readonly [field: string]: unknown;
}

export interface DraftData {
  readonly personal: Partial<Record<PersonalField, string>>;
  readonly experience: readonly DraftItem[];
  readonly education: readonly DraftItem[];
  readonly skills: readonly DraftItem[];
  readonly languages: readonly DraftItem[];
  readonly certifications: readonly DraftItem[];
}

export type PersonalField = "full_name" | "headline" | "city" | "country" | "phone" | "summary";
export type DraftSection = "experience" | "education" | "skills" | "languages" | "certifications";

export interface Draft {
  readonly id: string;
  readonly document_id: string;
  readonly state: DraftState;
  readonly provider: string;
  readonly synthetic: boolean;
  readonly data: DraftData;
  /** The profile revision this review was computed against; sent back on confirm. */
  readonly profile_revision: number;
  readonly conflicts: readonly { field: PersonalField; current: string; extracted: string }[];
}

export interface ConfirmBody {
  /** The profile revision the candidate reviewed (refused with `stale_revision` if it moved). */
  profile_revision: number;
  personal?: Partial<Record<PersonalField, string>>;
  replace?: PersonalField[];
  experience?: Record<string, unknown>[];
  education?: Record<string, unknown>[];
  skills?: Record<string, unknown>[];
  languages?: Record<string, unknown>[];
  certifications?: Record<string, unknown>[];
}

const CSRF_COOKIE = "cp_csrftoken";

function csrfFromCookie(): string | null {
  const match = document.cookie.split("; ").find((part) => part.startsWith(`${CSRF_COOKIE}=`));
  return match ? decodeURIComponent(match.slice(CSRF_COOKIE.length + 1)) : null;
}

export interface UploadHandle {
  readonly promise: Promise<CvDocument>;
  readonly cancel: () => void;
}

/** Upload a CV with progress (0–1) and cancel. Resolves with the document. */
export function uploadCv(file: File, onProgress: (fraction: number) => void): UploadHandle {
  const xhr = new XMLHttpRequest();
  const promise = (async () => {
    if (!csrfFromCookie()) await api.get("/auth/csrf");
    const token = csrfFromCookie() ?? "";
    return new Promise<CvDocument>((resolve, reject) => {
      xhr.open("POST", "/api/v1/me/documents/cv");
      xhr.withCredentials = true;
      xhr.setRequestHeader("X-CSRFToken", token);
      xhr.setRequestHeader("accept", "application/json");
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) onProgress(event.loaded / event.total);
      };
      xhr.onload = () => {
        let data: unknown = null;
        try {
          data = JSON.parse(xhr.responseText);
        } catch {
          data = null;
        }
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data as CvDocument);
          return;
        }
        const error = (data as { error?: ApiErrorBody } | null)?.error;
        reject(
          new ApiError(
            xhr.status,
            error ?? { code: "server_error", message: "Something went wrong. Try again later." },
            data,
          ),
        );
      };
      xhr.onerror = () => {
        reject(
          new ApiError(0, {
            code: "network_error",
            message: "The service could not be reached. Check your connection and try again.",
          }),
        );
      };
      xhr.onabort = () => {
        reject(new ApiError(0, { code: "upload_cancelled", message: "Upload cancelled." }));
      };
      const form = new FormData();
      form.append("file", file);
      xhr.send(form);
    });
  })();
  return {
    promise,
    cancel: () => {
      xhr.abort();
    },
  };
}

export const documentsApi = {
  list: () => api.get<{ documents: CvDocument[] }>("/me/documents"),
  get: (id: string) => api.get<CvDocument>(`/me/documents/${id}`),
  retry: (id: string) => api.post<CvDocument>(`/me/documents/${id}/extraction/retry`),
  downloadUrl: (id: string) =>
    api.post<{ url: string; expires_in: number }>(`/me/documents/${id}/download-url`),
  draft: (id: string) => api.get<Draft>(`/me/documents/${id}/draft`),
  confirm: (id: string, body: ConfirmBody) =>
    api.post<{ profile: Profile; decision: Record<string, unknown> }>(
      `/me/documents/${id}/draft/confirm`,
      body,
    ),
  reject: (id: string) => api.post<Draft>(`/me/documents/${id}/draft/reject`),
};

export const MAX_CV_BYTES = 10 * 1024 * 1024;
const ACCEPTED = {
  "application/pdf": ".pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
} as const;

/** Client-side check before uploading (the server checks again, including content). */
export function checkFile(file: File): string | null {
  const name = file.name.toLowerCase();
  const typeOk = file.type in ACCEPTED || Object.values(ACCEPTED).some((ext) => name.endsWith(ext));
  if (!typeOk) return "Upload a PDF or Word (.docx) file.";
  if (file.size === 0) return "The file is empty.";
  if (file.size > MAX_CV_BYTES) return "The file is larger than 10 MB.";
  return null;
}

export type PipelineView =
  | "scanning"
  | "blocked"
  | "extracting"
  | "failed"
  | "unavailable"
  | "review_ready"
  | "confirmed"
  | "rejected";

/** What the candidate sees for a document's current state (CV_PIPELINE.md, UI states). */
export function pipelineView(document: CvDocument): PipelineView {
  if (document.draft?.state === "confirmed") return "confirmed";
  if (document.draft?.state === "rejected") return "rejected";
  if (document.draft) return "review_ready";
  const state = document.extraction?.state;
  if (document.scan_state === "infected" || document.scan_state === "scan_failed") return "blocked";
  if (state === "blocked") return "blocked";
  if (state === "failed") return "failed";
  if (state === "unavailable") return "unavailable";
  if (state === "pending" || state === "running") return "extracting";
  return "scanning";
}

/** States that can still change on their own (polling continues). */
export function isSettling(view: PipelineView): boolean {
  return view === "scanning" || view === "extracting";
}

export const ERROR_MESSAGES: Record<string, string> = {
  unreadable: "We could not read this file. It may be damaged or in an unusual format.",
  encrypted: "This PDF is password-protected.",
  no_text: "We found no text in this file. It may be a scanned image.",
  too_large: "This file has more text than we can read.",
  parser_limit: "This file took too long to read.",
  file_changed: "The stored file did not match your upload.",
  file_blocked: "The file did not pass the security check.",
  ai_timeout: "Reading your CV took too long.",
  ai_provider_unavailable: "The reading service is temporarily unavailable.",
  ai_invalid_output: "The reading service returned something we could not use.",
  ai_disabled: "CV reading is switched off at the moment.",
  ai_budget_exceeded: "CV reading is not available for your account right now.",
  ai_task_disabled: "CV reading is switched off at the moment.",
  storage_unavailable: "File storage was unavailable.",
  internal_error: "Something went wrong while reading your CV.",
  lease_expired: "Reading your CV was interrupted.",
};

// Generated CV versions ------------------------------------------------------------------

export type CvFormat = "pdf" | "docx";

export interface CvSnapshot {
  readonly full_name: string;
  readonly headline: string;
  readonly city: string;
  readonly country: string;
  readonly country_name: string;
  readonly summary: string;
  readonly experience: readonly {
    title: string;
    company: string;
    location: string;
    start_month: string | null;
    end_month: string | null;
    is_current: boolean;
    description: string;
  }[];
  readonly education: readonly {
    institution: string;
    qualification: string;
    field_of_study: string;
    start_month: string | null;
    end_month: string | null;
    description: string;
  }[];
  readonly skills: readonly { name: string; proficiency: string }[];
  readonly languages: readonly { name: string; proficiency: string }[];
  readonly certifications: readonly {
    name: string;
    issuer: string;
    issued_month: string | null;
    expires_month: string | null;
  }[];
}

export interface CvVersion {
  readonly id: string;
  readonly number: number;
  readonly format: CvFormat;
  readonly template_version: string;
  readonly profile_revision: number;
  readonly size: number;
  readonly sha256: string;
  readonly created_at: string;
  readonly snapshot?: CvSnapshot;
}

export interface CvPreview {
  readonly profile_revision: number;
  readonly template_version: string;
  readonly snapshot: CvSnapshot;
  readonly ready: boolean;
  readonly missing: readonly string[];
}

export const versionsApi = {
  preview: () => api.get<CvPreview>("/me/cv-versions/preview"),
  list: () => api.get<{ versions: CvVersion[] }>("/me/cv-versions"),
  get: (id: string) => api.get<CvVersion>(`/me/cv-versions/${id}`),
  /** `profileRevision` is the revision of the preview the candidate saw. */
  generate: (format: CvFormat, profileRevision: number) =>
    api.post<CvVersion>("/me/cv-versions", { format, profile_revision: profileRevision }),
  downloadUrl: (id: string) =>
    api.post<{ url: string; expires_in: number }>(`/me/cv-versions/${id}/download-url`),
};
