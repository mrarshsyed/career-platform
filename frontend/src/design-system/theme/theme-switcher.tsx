"use client";

import { useId } from "react";
import { themes } from "../tokens/semantic.ts";
import { themePreferences, type ThemePreference } from "./theme-config.ts";
import { useTheme } from "./use-theme.ts";

const labels: Record<ThemePreference, string> = {
  light: themes.light.label,
  dark: themes.dark.label,
  system: "System",
};

/** Accessible radio group for the theme preference (native inputs, keyboard operable). */
export function ThemeSwitcher({ legend = "Theme" }: { legend?: string }) {
  const { preference, setPreference } = useTheme();
  const name = useId();
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-label-lg text-foreground mb-2">{legend}</legend>
      <div className="border-input bg-card inline-flex w-fit rounded-md border p-0.5">
        {themePreferences.map((option) => (
          <label
            key={option}
            className="text-label-lg text-muted-foreground has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-(--focus-ring-color) relative flex min-h-(--target-min) cursor-pointer items-center rounded-sm px-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
          >
            <input
              type="radio"
              name={name}
              value={option}
              checked={preference === option}
              onChange={() => {
                setPreference(option);
              }}
              className="absolute inset-0 cursor-pointer appearance-none rounded-sm opacity-0"
            />
            {labels[option]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
