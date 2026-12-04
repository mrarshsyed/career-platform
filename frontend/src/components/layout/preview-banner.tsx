import { PREVIEW_BUILD_MARKER } from "@/config/preview";

/**
 * Labels every shell preview in the Design System Studio (D-006, D-018): a
 * fixture account, no sign-in and no data, development builds only. Carries the
 * marker string that the build check searches for in staging and production output.
 */
export function PreviewBanner({ area }: { area: string }) {
  return (
    <div
      role="note"
      data-preview-marker={PREVIEW_BUILD_MARKER}
      className="border-warning-border bg-warning-surface text-warning-surface-foreground text-body-sm border-b px-4 py-1.5 text-center"
    >
      <strong className="font-semibold">{area} shell preview.</strong> Development build only: a
      fixture account, no sign-in, no data and no working features yet.
    </div>
  );
}
