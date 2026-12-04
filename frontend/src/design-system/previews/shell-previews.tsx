/**
 * Shell preview harness for the Design System Studio (Package 2A).
 *
 * The real `/career`, `/employer` and `/admin` shells now require a signed-in
 * account. To keep layout, navigation, accessibility and responsive checks
 * running without a backend, the same shell components render here with
 * navigation re-based under `/design-system/previews/<area>` and a labelled
 * fixture account. Development builds only (D-018): these are `.studio.tsx`
 * routes, and the banner carries the preview marker that the build check
 * searches for.
 */
import type { ReactNode } from "react";
import { CandidateShell } from "@/components/layout/candidate-shell";
import { PreviewBanner } from "@/components/layout/preview-banner";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { areaNavigations, type AreaNavigation } from "@/config/navigation";
import type { Viewer } from "@/lib/auth/types";

export const PREVIEW_ROOT = "/design-system/previews";

/** URL segment → navigation area. */
const PREVIEW_AREAS = {
  career: "candidate",
  employer: "employer",
  admin: "admin",
} as const;

export type PreviewArea = keyof typeof PREVIEW_AREAS;

export const FIXTURE_VIEWER: Viewer = {
  fullName: "Preview fixture account",
  email: "preview@example.invalid",
};

export function isPreviewArea(value: string): value is PreviewArea {
  return Object.hasOwn(PREVIEW_AREAS, value);
}

export function previewNavigation(area: PreviewArea): AreaNavigation {
  return { ...areaNavigations[PREVIEW_AREAS[area]], basePath: `${PREVIEW_ROOT}/${area}` };
}

export function PreviewShell({ area, children }: { area: PreviewArea; children: ReactNode }) {
  const navigation = previewNavigation(area);
  const banner = <PreviewBanner area={navigation.label} />;
  if (area === "career") {
    return (
      <CandidateShell
        viewer={FIXTURE_VIEWER}
        navigation={navigation}
        banner={banner}
        canSignOut={false}
      >
        {children}
      </CandidateShell>
    );
  }
  return (
    <WorkspaceShell
      navigation={navigation}
      viewer={FIXTURE_VIEWER}
      banner={banner}
      canSignOut={false}
    >
      {children}
    </WorkspaceShell>
  );
}
