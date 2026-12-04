/**
 * Application shell previews (Package 1, moved into the studio in Package 2A).
 *
 * `/career`, `/employer` and `/admin` are authenticated areas since Package 2A.
 * Their shells can still be inspected without an account at
 * `/design-system/previews/<area>`, which is part of the Design System Studio and
 * therefore exists only in development builds (`.studio.tsx`, D-018). The
 * preview banner renders this marker so the build check can prove the previews
 * are absent from staging and production output.
 */
export const PREVIEW_BUILD_MARKER = "cp-shell-preview-v1";
