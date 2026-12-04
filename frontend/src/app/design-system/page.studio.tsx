import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { publicEnv } from "@/config/env";
import { isStudioEnabled } from "@/config/studio";
import { DesignSystemStudio } from "@/design-system/studio/studio";

/**
 * Design System Studio route (D-018).
 *
 * The `.studio.tsx` extension is only registered in development builds
 * (next.config.ts), so this file is not part of staging or production builds.
 * The environment check below is a second, independent guard.
 */
export const metadata: Metadata = {
  title: "Design System Studio",
  robots: { index: false, follow: false },
};

export default function DesignSystemStudioPage() {
  if (!isStudioEnabled(publicEnv.appEnvironment)) {
    notFound();
  }
  return <DesignSystemStudio siteUrl={publicEnv.siteUrl.origin} />;
}
