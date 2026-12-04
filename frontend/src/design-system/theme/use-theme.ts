"use client";

import { useCallback, useSyncExternalStore } from "react";
import type { ThemeName } from "../tokens/semantic.ts";
import { resolveTheme, type ThemePreference } from "./theme-config.ts";
import { readPreference, subscribe, systemPrefersDark, writePreference } from "./theme-store.ts";

export interface ThemeState {
  /** What the person chose. `null` during server rendering and hydration. */
  readonly preference: ThemePreference | null;
  /** The theme in effect. `null` during server rendering and hydration. */
  readonly theme: ThemeName | null;
  readonly setPreference: (preference: ThemePreference) => void;
}

const getServerSnapshot = () => null;

export function useTheme(): ThemeState {
  const preference = useSyncExternalStore<ThemePreference | null>(
    subscribe,
    readPreference,
    getServerSnapshot,
  );
  const prefersDark = useSyncExternalStore<boolean | null>(
    subscribe,
    systemPrefersDark,
    getServerSnapshot,
  );
  const setPreference = useCallback((next: ThemePreference) => {
    writePreference(next);
  }, []);
  const theme =
    preference === null || prefersDark === null ? null : resolveTheme(preference, prefersDark);
  return { preference, theme, setPreference };
}
