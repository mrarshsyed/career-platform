import { runInThisContext } from "node:vm";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  isThemePreference,
  resolveTheme,
  THEME_STORAGE_KEY,
  themeInitScript,
} from "./theme-config";
import { ThemeController } from "./theme-controller";
import { ThemeSwitcher } from "./theme-switcher";

/** Controllable matchMedia for "(prefers-color-scheme: dark)". */
function mockSystemTheme(initialDark: boolean) {
  let dark = initialDark;
  const listeners = new Set<() => void>();
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      get matches() {
        return query.includes("dark") ? dark : false;
      },
      media: query,
      addEventListener: (_: string, listener: () => void) => listeners.add(listener),
      removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
    })),
  );
  return {
    setDark(value: boolean) {
      dark = value;
      for (const listener of listeners) listener();
    },
  };
}

function runInitScript() {
  // The production script is a string inlined into <head>; execute it as the browser would.
  runInThisContext(themeInitScript);
}

const root = () => document.documentElement;

beforeEach(() => {
  localStorage.clear();
  root().removeAttribute("data-theme");
  root().removeAttribute("data-theme-preference");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("theme preference model", () => {
  it("accepts only light, dark and system", () => {
    expect(isThemePreference("dark")).toBe(true);
    expect(isThemePreference("system")).toBe(true);
    expect(isThemePreference("high-contrast")).toBe(false);
    expect(isThemePreference(null)).toBe(false);
  });

  it("resolves system against the operating system preference", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
    expect(resolveTheme("light", true)).toBe("light");
  });
});

describe("pre-paint theme script", () => {
  it("follows the system preference when nothing is stored", () => {
    mockSystemTheme(true);
    runInitScript();
    expect(root().dataset.theme).toBe("dark");
    expect(root().dataset.themePreference).toBe("system");
  });

  it("applies a stored preference over the system preference", () => {
    mockSystemTheme(true);
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    runInitScript();
    expect(root().dataset.theme).toBe("light");
    expect(root().dataset.themePreference).toBe("light");
  });

  it("treats an invalid stored value as system", () => {
    mockSystemTheme(false);
    localStorage.setItem(THEME_STORAGE_KEY, "<script>");
    runInitScript();
    expect(root().dataset.theme).toBe("light");
    expect(root().dataset.themePreference).toBe("system");
  });

  it("never throws when storage is blocked", () => {
    mockSystemTheme(true);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    expect(runInitScript).not.toThrow();
    expect(root().dataset.theme).toBe("dark");
  });

  it("contains no interpolated user data", () => {
    expect(themeInitScript).toContain(JSON.stringify(THEME_STORAGE_KEY));
    expect(themeInitScript).not.toMatch(/innerHTML|eval\(/);
  });
});

describe("ThemeSwitcher and ThemeController", () => {
  it("persists the chosen theme and applies it to <html>", () => {
    mockSystemTheme(false);
    render(<ThemeSwitcher />);
    expect(screen.getByRole("radio", { name: "System" })).toBeChecked();

    fireEvent.click(screen.getByRole("radio", { name: "Dark" }));

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(root().dataset.theme).toBe("dark");
    expect(screen.getByRole("radio", { name: "Dark" })).toBeChecked();
  });

  it("is a labelled group of native radios", () => {
    mockSystemTheme(false);
    render(<ThemeSwitcher legend="Colour theme" />);
    expect(screen.getByRole("group", { name: "Colour theme" })).toBeInTheDocument();
    expect(screen.getAllByRole("radio").map((radio) => radio.getAttribute("value"))).toEqual([
      "light",
      "dark",
      "system",
    ]);
  });

  it("follows live system changes while the preference is system", () => {
    const system = mockSystemTheme(false);
    render(<ThemeController />);
    expect(root().dataset.theme).toBe("light");
    act(() => {
      system.setDark(true);
    });
    expect(root().dataset.theme).toBe("dark");
  });

  it("ignores system changes when an explicit theme is stored", () => {
    const system = mockSystemTheme(false);
    localStorage.setItem(THEME_STORAGE_KEY, "light");
    render(<ThemeController />);
    act(() => {
      system.setDark(true);
    });
    expect(root().dataset.theme).toBe("light");
  });

  it("picks up a preference changed in another tab", () => {
    mockSystemTheme(false);
    render(<ThemeController />);
    act(() => {
      localStorage.setItem(THEME_STORAGE_KEY, "dark");
      window.dispatchEvent(new StorageEvent("storage", { key: THEME_STORAGE_KEY }));
    });
    expect(root().dataset.theme).toBe("dark");
  });
});
