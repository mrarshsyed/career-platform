import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { CandidateShell } from "@/components/layout/candidate-shell";
import { publicEnv } from "@/config/env";

import { isShellPreviewEnabled } from "@/config/preview";

/**
 * Candidate shell preview (Package 1). Development builds only: the
 * `.preview.tsx` extension is registered only for development (next.config.ts),
 * and this layout checks again at render time. Not a security boundary.
 */
export const metadata: Metadata = {
  title: { template: "%s · Candidate preview", default: "Candidate preview" },
  robots: { index: false, follow: false },
};

export default function CandidatePreviewLayout({ children }: Readonly<{ children: ReactNode }>) {
  if (!isShellPreviewEnabled(publicEnv.appEnvironment)) notFound();
  return <CandidateShell>{children}</CandidateShell>;
}
