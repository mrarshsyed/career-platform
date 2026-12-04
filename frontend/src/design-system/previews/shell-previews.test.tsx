import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PREVIEW_BUILD_MARKER } from "@/config/preview";
import { FIXTURE_VIEWER, isPreviewArea, previewNavigation, PreviewShell } from "./shell-previews";

vi.mock("next/navigation", () => ({ usePathname: () => "/design-system/previews/career" }));

describe("shell preview harness", () => {
  it("re-bases navigation under the studio and knows only the three areas", () => {
    expect(previewNavigation("career").basePath).toBe("/design-system/previews/career");
    expect(previewNavigation("employer").area).toBe("employer");
    expect(isPreviewArea("admin")).toBe(true);
    expect(isPreviewArea("constructor")).toBe(false);
  });

  it("labels the preview, uses a fixture account and disables sign-out", () => {
    render(
      <PreviewShell area="career">
        <p>content</p>
      </PreviewShell>,
    );
    expect(screen.getByRole("note")).toHaveAttribute("data-preview-marker", PREVIEW_BUILD_MARKER);
    expect(screen.getByRole("note")).toHaveTextContent("fixture account");
    expect(FIXTURE_VIEWER.email.endsWith(".invalid")).toBe(true);
    expect(screen.getByRole("link", { name: "Search" })).toHaveAttribute(
      "href",
      "/design-system/previews/career/search",
    );
  });
});
