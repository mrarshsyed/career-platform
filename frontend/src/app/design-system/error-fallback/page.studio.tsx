import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { publicEnv } from "@/config/env";
import { isStudioEnabled } from "@/config/studio";
import { GlobalErrorHarness } from "@/design-system/studio/global-error-harness";

/**
 * Global error fallback harness (Package 1 finalization). Part of the Design System
 * Studio: development builds only (D-018), same exclusion mechanism and guard.
 */
export const metadata: Metadata = {
  title: "Global error fallback · Design System Studio",
  robots: { index: false, follow: false },
};

export default function GlobalErrorFallbackPage() {
  if (!isStudioEnabled(publicEnv.appEnvironment)) notFound();
  return <GlobalErrorHarness />;
}
