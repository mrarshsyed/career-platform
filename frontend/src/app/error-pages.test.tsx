import { fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { GlobalErrorView } from "@/components/states/global-error-view";
import { globalErrorContent, notFoundContent } from "@/modules/public/not-found-content";
import GlobalError from "./global-error";
import RootNotFound, { metadata as notFoundMetadata } from "./not-found";

vi.mock("next/navigation", () => ({ usePathname: () => "/missing" }));

describe("Root not-found page (IMP-042)", () => {
  it("uses the approved wording, one home action and the public frame", () => {
    render(<RootNotFound />);
    expect(screen.getByRole("heading", { level: 1, name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByText(notFoundContent.description)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
  });

  it("is not indexable and carries a page title", () => {
    expect(notFoundMetadata.robots).toEqual({ index: false, follow: false });
    expect(notFoundMetadata.title).toBe("Page not found");
  });

  it("links only to destinations that exist", () => {
    render(<RootNotFound />);
    const hrefs = screen.getAllByRole("link").map((link) => link.getAttribute("href") ?? "");
    for (const href of hrefs) {
      if (href.startsWith("#")) {
        // In-page link (skip link): its target must be on this page.
        expect(document.getElementById(href.slice(1))).not.toBeNull();
      } else {
        // Home, or a landing-page section anchor that the landing page renders.
        expect(href).toMatch(/^\/(#(capabilities|how-it-works|availability))?$/);
      }
    }
  });
});

describe("Global error fallback (IMP-042)", () => {
  it("renders its own document without exposing error details", () => {
    const error = Object.assign(new Error("db password=hunter2 at /srv/internal.ts:42"), {
      digest: "digest-123",
    });
    const html = renderToStaticMarkup(<GlobalError error={error} retry={() => undefined} />);
    expect(html).toMatch(/^<html lang="en" dir="ltr"/);
    expect(html).toContain("<body");
    expect(html).toContain(globalErrorContent.title);
    expect(html).toContain(globalErrorContent.description);
    expect(html).toContain('content="noindex, nofollow"');
    expect(html).not.toContain("hunter2");
    expect(html).not.toContain("internal.ts");
    expect(html).not.toContain("digest-123");
  });

  it("retries through the provided callback and offers a full-page return home", () => {
    const retry = vi.fn();
    render(<GlobalErrorView onRetry={retry} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Something went wrong" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledTimes(1);
    const home = screen.getByRole("link", { name: "Back to home" });
    expect(home).toHaveAttribute("href", "/");
    expect(home.tagName).toBe("A");
  });
});
