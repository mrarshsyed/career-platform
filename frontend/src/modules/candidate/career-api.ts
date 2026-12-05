/**
 * Typed client for Package 4 career intelligence (docs/package-4/API_V1.md). Every
 * route is under `/me/`; the backend takes the owner from the session.
 */
import { api } from "@/lib/api/client";

export type FactSource = "manual" | "cv_confirmed" | "profile";

export interface Fact {
  readonly kind: string;
  readonly label: string;
  readonly source: FactSource;
}

export interface Link {
  readonly label: string;
  readonly href: string;
}

export interface LevelEstimate {
  readonly status: "estimated" | "insufficient_information";
  readonly level: string | null;
  readonly label: string | null;
  readonly basis: readonly string[];
  readonly evidence: readonly string[];
  readonly missing: readonly string[];
}

export interface Strength {
  readonly kind: string;
  readonly text: string;
  readonly evidence: readonly string[];
}

export interface MissingItem {
  readonly key: string;
  readonly text: string;
  readonly link: Link;
}

export type RequirementStatus =
  | "met"
  | "mentioned_not_listed"
  | "level_unconfirmed"
  | "unconfirmed"
  | "below_level"
  | "insufficient_experience"
  | "expired"
  | "not_matched"
  | "not_mentioned";

export interface Requirement {
  readonly id: string;
  readonly kind: "skill" | "experience" | "certification" | "education";
  readonly name: string;
  readonly importance: "core" | "helpful";
  readonly status: RequirementStatus;
  readonly detail: string;
  readonly evidence: readonly string[];
  readonly basis: string;
}

export interface CareerPath {
  readonly role: {
    readonly id: string;
    readonly title: string;
    readonly family: string;
    readonly level: string;
  };
  readonly fit: readonly { readonly text: string; readonly evidence: readonly string[] }[];
  readonly requirements: readonly Requirement[];
}

export interface Action {
  readonly id: string;
  readonly priority: number;
  readonly title: string;
  readonly reason: string;
  readonly evidence: readonly string[];
  readonly link: Link | null;
}

export interface CareerAnalysis {
  readonly version: string;
  readonly profile_revision: number;
  readonly computed_at: string;
  /** `available: false` where no approved role data exists (production): no paths. */
  readonly catalogue: {
    readonly id: string | null;
    readonly fixture: boolean;
    readonly available: boolean;
    readonly notice: string;
  };
  readonly level: LevelEstimate;
  readonly strengths: {
    readonly status: "available" | "insufficient_information";
    readonly items: readonly Strength[];
  };
  readonly missing_information: readonly MissingItem[];
  readonly paths: {
    readonly status: "available" | "insufficient_information" | "unavailable";
    readonly reason: "no_approved_catalogue" | null;
    readonly unmatched_targets: readonly string[];
    readonly items: readonly CareerPath[];
    readonly missing: readonly string[];
  };
  readonly action_plan: readonly Action[];
  readonly facts: Readonly<Record<string, Fact>>;
}

export type AgentReason =
  "ai_disabled" | "ai_budget_exceeded" | "ai_unavailable" | "ai_invalid_output";

export interface AgentAvailability {
  readonly available: boolean;
  readonly reason: AgentReason | null;
  readonly simulated: boolean;
  readonly limits: { readonly question_max_chars: number; readonly per_hour: number };
}

export interface AgentAnswer {
  readonly answer: string;
  readonly evidence_status: "supported" | "partial" | "insufficient";
  readonly supporting_facts: readonly (Fact & { readonly ref: string })[];
  readonly limitations: string;
  readonly simulated: boolean;
  readonly profile_revision: number;
  readonly request_id: string;
}

export const careerApi = {
  analysis: () => api.get<CareerAnalysis>("/me/career/analysis"),
  agent: () => api.get<AgentAvailability>("/me/career/agent"),
  ask: (question: string) => api.post<AgentAnswer>("/me/career/agent/questions", { question }),
  /** Only the revision, to mark agent answers built from an older profile. */
  profileRevision: () =>
    api.get<{ readonly revision: number }>("/me/profile").then((p) => p.revision),
};
