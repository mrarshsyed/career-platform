/**
 * Design System Studio availability (D-018).
 *
 * The studio exists only in development builds. `next.config.ts` adds the
 * `studio.tsx` page extension only when this returns true, so staging and
 * production builds do not contain the route or its code at all. The page also
 * checks again at render time (defence in depth).
 */
import type { AppEnvironment } from "./app-environment.ts";

export const STUDIO_PATH = "/design-system";
export const STUDIO_PAGE_EXTENSION = "studio.tsx";
/** Unique string rendered only by the studio; the exclusion check searches build output for it. */
export const STUDIO_BUILD_MARKER = "cp-design-system-studio-v1";

export function isStudioEnabled(appEnvironment: AppEnvironment | null): boolean {
  return appEnvironment === "development";
}
