import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LandingPage } from "./landing-page";

describe("LandingPage", () => {
  it("has one h1 and the reference section structure", () => {
    render(<LandingPage />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Your career deserves its own intelligence.",
    );
    for (const id of ["capabilities", "how-it-works", "availability"]) {
      expect(document.getElementById(id)).not.toBeNull();
    }
  });

  it("presents capabilities as planned and says registration is not open", () => {
    render(<LandingPage />);
    expect(screen.getAllByText("Planned")).toHaveLength(6);
    expect(screen.getByText(/not yet open for registration/)).toBeInTheDocument();
    expect(screen.getByText(/registration is not open yet/)).toBeInTheDocument();
  });

  it("invents no statistics, testimonials, customers or operational claims", () => {
    const { container } = render(<LandingPage />);
    const text = container.textContent;
    expect(text).not.toMatch(
      /\d[\d,.]*\s*(\+|k\b|%|users|professionals|companies|employers|jobs)/i,
    );
    expect(text).not.toMatch(
      /thousands|trusted by|testimonial|credit card|in seconds|try it now|free/i,
    );
    expect(container.querySelectorAll("img")).toHaveLength(0);
    // No links to sign-up or application routes that do not exist publicly.
    for (const link of screen.getAllByRole("link")) {
      expect(link.getAttribute("href")).toMatch(/^#[a-z-]+$/);
    }
  });
});
