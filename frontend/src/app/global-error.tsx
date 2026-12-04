"use client";

import { useEffect } from "react";
import { GlobalErrorView } from "@/components/states/global-error-view";
import { fontVariables } from "@/design-system/fonts";
import {
  isThemePreference,
  resolveTheme,
  SYSTEM_DARK_QUERY,
  THEME_STORAGE_KEY,
} from "@/design-system/theme/theme-config";
import { defaultLocale, directionFor } from "@/design-system/tokens/typography";
import { globalErrorContent } from "@/modules/public/not-found-content";
import "./globals.css";

/**
 * Global error fallback (IMP-042). Replaces the root layout when the layout itself fails,
 * so it renders its own document and imports the global styles directly. It does not use
 * the theme controller or any other provider: before hydration the CSS follows the system
 * colour scheme; afterwards the stored theme preference is applied if storage is readable.
 */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
      const preference = isThemePreference(stored) ? stored : "system";
      document.documentElement.setAttribute(
        "data-theme",
        resolveTheme(preference, window.matchMedia(SYSTEM_DARK_QUERY).matches),
      );
    } catch {
      // Storage or matchMedia unavailable: keep following the system preference via CSS.
    }
  }, []);

  return (
    <html lang={defaultLocale} dir={directionFor(defaultLocale)} className={fontVariables}>
      <body className="min-h-screen antialiased">
        <title>{globalErrorContent.title}</title>
        <meta name="robots" content="noindex, nofollow" />
        <GlobalErrorView onRetry={retry} />
      </body>
    </html>
  );
}
