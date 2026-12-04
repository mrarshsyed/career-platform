import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { publicEnv } from "@/config/env";
import { employerNavigation } from "@/config/navigation";
import { isShellPreviewEnabled } from "@/config/preview";

/**
 * Employer shell preview (Package 1). Development builds only: the
 * `.preview.tsx` extension is registered only for development (next.config.ts),
 * and this layout checks again at render time. Not a security boundary.
 */
export const metadata: Metadata = {
  title: { template: "%s · Employer preview", default: "Employer preview" },
  robots: { index: false, follow: false },
};

export default function EmployerPreviewLayout({ children }: Readonly<{ children: ReactNode }>) {
  if (!isShellPreviewEnabled(publicEnv.appEnvironment)) notFound();
  return <WorkspaceShell navigation={employerNavigation}>{children}</WorkspaceShell>;
}
