/**
 * Browser-side theme state (D-013): an external store over localStorage and the
 * system color-scheme query, read with useSyncExternalStore so server rendering
 * and hydration stay consistent.
 */
import type { ThemeName } from "../tokens/semantic.ts";
import {
  isThemePreference,
  resolveTheme,
  SYSTEM_DARK_QUERY,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from "./theme-config.ts";

const CHANGE_EVENT = "cp-theme-preference-change";

export function readPreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

export function systemPrefersDark(): boolean {
  return window.matchMedia(SYSTEM_DARK_QUERY).matches;
}

export function applyTheme(preference: ThemePreference): ThemeName {
  const theme = resolveTheme(preference, systemPrefersDark());
  const root = document.documentElement;
  root.setAttribute("data-theme", theme);
  root.setAttribute("data-theme-preference", preference);
  return theme;
}

export function writePreference(preference: ThemePreference): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Storage blocked: the choice still applies to this page view.
  }
  applyTheme(preference);
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

/** Notifies on same-tab changes, other-tab changes (storage event) and system changes. */
export function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia(SYSTEM_DARK_QUERY);
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_STORAGE_KEY || event.key === null) onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  media.addEventListener("change", onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
    media.removeEventListener("change", onChange);
  };
}
