import type { Metadata } from "next";
import type { ReactNode } from "react";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { AccessProblem } from "@/components/states/access-problem";
import { adminNavigation } from "@/config/navigation";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea, viewerOf } from "@/lib/auth/session";

/**
 * Super Admin area (Package 2A). Server-side route boundary: the backend confirms the
 * session on every request before any shell content is rendered. The backend API
 * enforces the same rules independently (docs/package-2a/PERMISSIONS.md).
 */
export const metadata: Metadata = {
  title: { template: "%s · Super Admin", default: "Super Admin" },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: Readonly<{ children: ReactNode }>) {
  const gate = await requireArea("admin", AREA_BASE_PATH.admin);
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} />;
  return (
    <WorkspaceShell navigation={adminNavigation} viewer={viewerOf(gate.me)}>
      {children}
    </WorkspaceShell>
  );
}
