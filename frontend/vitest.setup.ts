import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, vi } from "vitest";

// Unmount rendered trees between tests (Vitest globals are not enabled).
afterEach(() => {
  cleanup();
});

// next/font is compiled by Next.js at build time and has no runtime in Vitest.
// The stub exposes the configured CSS variable name as the class, like the real loader.
vi.mock("next/font/local", () => ({
  default: (options: { variable?: string }) => ({
    className: "next-font-stub",
    variable: `font-var${options.variable ?? ""}`,
    style: { fontFamily: "stub" },
  }),
}));
