/**
 * Theme preference model (D-013). Shared by the pre-paint script, the client
 * store and tests. Keep it free of browser globals at module level.
 */
import { themeNames, type ThemeName } from "../tokens/semantic.ts";

export const THEME_STORAGE_KEY = "cp-theme-preference";
export const SYSTEM_DARK_QUERY = "(prefers-color-scheme: dark)";

export type ThemePreference = ThemeName | "system";
export const themePreferences: readonly ThemePreference[] = [...themeNames, "system"];

export function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === "string" && (themePreferences as readonly string[]).includes(value);
}

export function resolveTheme(preference: ThemePreference, systemPrefersDark: boolean): ThemeName {
  if (preference === "system") return systemPrefersDark ? "dark" : "light";
  return preference;
}

/**
 * Inline script for <head>. Runs before the body is parsed, so the first paint
 * already uses the stored or system theme (no flash of the wrong theme). It only
 * sets data attributes on <html>; CSS does the rest. Any failure (storage blocked)
 * leaves no attribute, and the CSS media-query fallback follows the system.
 */
export const themeInitScript = `(function(){try{var d=document.documentElement,p=null;try{p=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)})}catch(e){}var v=${JSON.stringify(themePreferences)};if(v.indexOf(p)<0)p="system";var t=p==="system"?(window.matchMedia(${JSON.stringify(
  SYSTEM_DARK_QUERY,
)}).matches?"dark":"light"):p;d.setAttribute("data-theme",t);d.setAttribute("data-theme-preference",p)}catch(e){}})();`;
