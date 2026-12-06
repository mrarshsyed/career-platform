import type { Metadata } from "next";
import type { ReactNode } from "react";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { AccessProblem } from "@/components/states/access-problem";
import { employerNavigation } from "@/config/navigation";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea, viewerOf } from "@/lib/auth/session";

/**
 * Employer area (Package 2A). Server-side route boundary: the backend confirms the
 * session on every request before any shell content is rendered. The backend API
 * enforces the same rules independently (docs/package-2a/PERMISSIONS.md).
 */
export const metadata: Metadata = {
  title: { template: "%s · Employer", default: "Employer" },
  robots: { index: false, follow: false },
};

export default async function EmployerLayout({ children }: Readonly<{ children: ReactNode }>) {
  const gate = await requireArea("employer", AREA_BASE_PATH.employer);
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} />;
  return (
    <WorkspaceShell navigation={employerNavigation} viewer={viewerOf(gate.me)}>
      {children}
    </WorkspaceShell>
  );
}
