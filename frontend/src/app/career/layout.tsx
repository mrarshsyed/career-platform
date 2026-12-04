import type { Metadata } from "next";
import type { ReactNode } from "react";
import { CandidateShell } from "@/components/layout/candidate-shell";
import { AccessProblem } from "@/components/states/access-problem";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea, viewerOf } from "@/lib/auth/session";

/**
 * Candidate area (Package 2A). Server-side route boundary: the backend confirms the
 * session on every request before any shell content is rendered. The backend API
 * enforces the same rules independently (docs/package-2a/PERMISSIONS.md).
 */
export const metadata: Metadata = {
  title: { template: "%s · Candidate", default: "Candidate" },
  robots: { index: false, follow: false },
};

export default async function CareerLayout({ children }: Readonly<{ children: ReactNode }>) {
  const gate = await requireArea("career", AREA_BASE_PATH.career);
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} />;
  return <CandidateShell viewer={viewerOf(gate.me)}>{children}</CandidateShell>;
}
