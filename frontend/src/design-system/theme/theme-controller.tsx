"use client";

import { useEffect } from "react";
import { applyTheme, readPreference, subscribe } from "./theme-store.ts";

/**
 * Keeps <html data-theme> in sync after the pre-paint script: follows system
 * changes while the preference is "system" and changes made in other tabs.
 * Renders nothing.
 */
export function ThemeController() {
  useEffect(() => {
    const sync = () => {
      applyTheme(readPreference());
    };
    sync();
    return subscribe(sync);
  }, []);
  return null;
}
