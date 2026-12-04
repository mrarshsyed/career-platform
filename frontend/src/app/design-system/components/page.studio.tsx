import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { publicEnv } from "@/config/env";
import { isStudioEnabled } from "@/config/studio";
import { ComponentGallery } from "@/design-system/studio/component-gallery";

/**
 * Shared component gallery (Package 1). Part of the Design System Studio:
 * development builds only (D-018), same exclusion mechanism and guard.
 */
export const metadata: Metadata = {
  title: "Components · Design System Studio",
  robots: { index: false, follow: false },
};

export default function ComponentGalleryPage() {
  if (!isStudioEnabled(publicEnv.appEnvironment)) notFound();
  return <ComponentGallery />;
}
