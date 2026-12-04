import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

async function renderPage() {
  const { default: FoundationVerificationPage } = await import("./page");
  return render(<FoundationVerificationPage />);
}

describe("Foundation verification page", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("is labelled as a development placeholder", async () => {
    await renderPage();
    expect(screen.getByRole("note")).toHaveTextContent(
      "Development placeholder. Not a product screen.",
    );
  });

  it("has exactly one level-1 heading", async () => {
    await renderPage();
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent("Frontend foundation verification");
  });

  it("lists the four foundation checks", async () => {
    await renderPage();
    const items = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual([
      "Next.js App Router renders a server component",
      "Strict TypeScript and the @/* path alias resolve",
      "Tailwind CSS utilities are applied",
      "Typed public environment configuration is loaded",
    ]);
  });

  it("shows the default development environment", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", undefined);
    await renderPage();
    expect(screen.getByTestId("app-environment")).toHaveTextContent(/^development$/);
  });

  it("shows an explicitly configured environment", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_ENV", "staging");
    await renderPage();
    expect(screen.getByTestId("app-environment")).toHaveTextContent(/^staging$/);
  });
});
