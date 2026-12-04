import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { brand } from "@/config/brand";
import { brandMarkSvg } from "./brand-mark";
import { Logo } from "./logo";

describe("Logo (temporary brand identity)", () => {
  it("renders the configured name and monogram", () => {
    const { container } = render(<Logo />);
    expect(container).toHaveTextContent(`${brand.monogram}${brand.name}`);
    expect(container.firstElementChild).toHaveAttribute("data-brand-status", "temporary");
  });

  it("gives the mark-only variant an accessible name", () => {
    render(<Logo variant="mark" />);
    expect(screen.getByRole("img", { name: brand.name })).toBeInTheDocument();
  });

  it("omits the mark in the wordmark variant", () => {
    const { container } = render(<Logo variant="wordmark" />);
    expect(container).toHaveTextContent(brand.name);
    expect(container).not.toHaveTextContent(brand.monogram);
  });
});

describe("brand mark SVG (favicon)", () => {
  it("is generated from the brand configuration", () => {
    const svg = brandMarkSvg();
    expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    expect(svg).toContain(`>${brand.monogram}</text>`);
    expect(svg).toContain('stop-color="#4f46e5"');
    expect(svg).toContain('stop-color="#9333ea"');
  });
});
