/**
 * Application status labels (Package 5C). Candidates and employers see the same words,
 * except that a rejection reads "Not selected" (DEC-5C-6). No reason is recorded.
 */
import type { BadgeTone } from "@/components/ui/badge";
import type { ApplicationStatus } from "./types";

export const APPLICATION_STATUS_LABEL: Record<ApplicationStatus, string> = {
  submitted: "Submitted",
  in_review: "In review",
  shortlisted: "Shortlisted",
  rejected: "Not selected",
  withdrawn: "Withdrawn",
};

export const APPLICATION_STATUS_TONE: Record<ApplicationStatus, BadgeTone> = {
  submitted: "info",
  in_review: "primary",
  shortlisted: "success",
  rejected: "neutral",
  withdrawn: "neutral",
};
