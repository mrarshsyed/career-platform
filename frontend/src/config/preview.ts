/**
 * Application shell previews (Package 1, D-006).
 *
 * The candidate, employer and Super Admin shells have no authentication until
 * Package 2. Until then they exist only in development builds, exactly like
 * the Design System Studio (D-018): their route files use the `preview.tsx`
 * page extension, which `next.config.ts` registers only for development. In
 * staging and production builds the routes are not compiled and return 404.
 * The layouts also check the environment at render time (defence in depth).
 *
 * This is not a security boundary. Real authorization is server-side and
 * arrives with Package 2.
 */
import type { AppEnvironment } from "./app-environment.ts";

export const PREVIEW_PAGE_EXTENSION = "preview.tsx";
/** Unique string rendered only by shell previews; the exclusion check searches build output for it. */
export const PREVIEW_BUILD_MARKER = "cp-shell-preview-v1";

export function isShellPreviewEnabled(appEnvironment: AppEnvironment | null): boolean {
  return appEnvironment === "development";
}
