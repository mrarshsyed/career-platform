import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import type { CareerAnalysis } from "./career-api";
import { emptyAnalysis, fullAnalysis, noCatalogueAnalysis } from "./career-fixtures.test-data";

const server = vi.hoisted(() => ({
  analysis: null as CareerAnalysis | null,
  error: null as Error | null,
}));

vi.mock("./career-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./career-api")>();
  return {
    ...actual,
    careerApi: {
      ...actual.careerApi,
      analysis: () =>
        server.error ? Promise.reject(server.error) : Promise.resolve(server.analysis),
    },
  };
});

const { CareerOverview } = await import("./career-overview");
const { CareerPaths } = await import("./career-paths");

beforeEach(() => {
  server.analysis = fullAnalysis;
  server.error = null;
});

describe("Career Home overview", () => {
  it("shows the estimate with its basis and evidence, never a score", async () => {
    render(<CareerOverview />);
    expect(await screen.findByText("Mid-level")).toBeInTheDocument();
    expect(screen.getByText(/About 4 years of experience/)).toBeInTheDocument();
    expect(screen.getAllByText("Data Analyst at Example Ltd").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/From your CV, confirmed by you/).length).toBeGreaterThan(0);
    expect(screen.getByText(/not a score or a prediction of hiring/)).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/\d+\s*%/);
  });

  it("shows insufficient information and a first step for an empty profile", async () => {
    server.analysis = emptyAnalysis;
    render(<CareerOverview />);
    expect((await screen.findAllByText("Insufficient information")).length).toBeGreaterThanOrEqual(
      3,
    );
    expect(screen.getByRole("link", { name: "Add experience" })).toHaveAttribute(
      "href",
      "/career/onboarding?step=experience",
    );
    expect(screen.getByRole("link", { name: "Start setting up" })).toHaveAttribute(
      "href",
      "/career/onboarding",
    );
  });

  it("limits Career Home to the first three actions and links to Grow", async () => {
    render(<CareerOverview />);
    await screen.findByText("Mid-level");
    expect(screen.getByText("3. Third action")).toBeInTheDocument();
    expect(screen.queryByText("4. Fourth action")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "See career paths and your full plan" }),
    ).toHaveAttribute("href", "/career/grow");
    expect(screen.getByText("Test fixture data")).toBeInTheDocument();
  });

  it("shows an error state when the analysis cannot be loaded", async () => {
    server.error = new ApiError(500, { code: "server_error", message: "x" });
    render(<CareerOverview />);
    expect(await screen.findByText("Your career analysis could not be loaded")).toBeInTheDocument();
  });
});

describe("Grow: career paths", () => {
  it("labels fixture data on the page and on every role", async () => {
    render(<CareerPaths />);
    const card = await screen.findByRole("heading", { name: "Senior Data Analyst" });
    expect(screen.getByText(/Test fixture data: synthetic roles/)).toBeInTheDocument();
    expect(
      within(card.closest("div") as HTMLElement).getByText("Test fixture data"),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Basis: Synthetic requirement/).length).toBe(6);
  });

  it("separates gaps from facts the profile does not mention", async () => {
    render(<CareerPaths />);
    await screen.findByRole("heading", { name: "Senior Data Analyst" });
    const group = (id: string) => document.querySelector(`[data-group="${id}"]`) as HTMLElement;
    expect(within(group("gaps")).getByText("SQL")).toBeInTheDocument();
    expect(within(group("mentioned")).getByText("Python")).toBeInTheDocument();
    expect(within(group("silent")).getByText("Stakeholder management")).toBeInTheDocument();
    expect(within(group("silent")).getByText(/does not mean you lack them/)).toBeInTheDocument();
    expect(within(group("met")).getByText("Data visualisation")).toBeInTheDocument();
    expect(within(group("gaps")).queryByText("Stakeholder management")).not.toBeInTheDocument();
  });

  it("explains why a path fits and lists unmatched targets", async () => {
    render(<CareerPaths />);
    expect(
      await screen.findByText("A common next step from your role as Data Analyst."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Marine Biologist: their requirements cannot be compared yet/),
    ).toBeInTheDocument();
  });

  it("shows the full plan in priority order with links to existing screens", async () => {
    render(<CareerPaths />);
    await screen.findByRole("heading", { name: "Your next steps" });
    const items = within(
      screen.getByRole("heading", { name: "Your next steps" }).parentElement as HTMLElement,
    )
      .getAllByRole("listitem")
      .map((li) => li.textContent)
      // Evidence lists are nested inside each step; keep only the numbered steps.
      .filter((text) => /^\d+\. /.test(text));
    expect(items).toHaveLength(4);
    expect(items[0]).toMatch(/^1\. List Python as a skill/);
    expect(items[3]).toMatch(/^4\. Fourth action/);
    expect(screen.getByRole("link", { name: "Edit skills" })).toHaveAttribute(
      "href",
      "/career/profile#profile-skills",
    );
  });

  it("shows insufficient information when no path can be suggested", async () => {
    server.analysis = emptyAnalysis;
    render(<CareerPaths />);
    expect(await screen.findByText("Insufficient information")).toBeInTheDocument();
  });

  it("keeps unconfirmed requirements out of Met and shows a different qualification as a gap", async () => {
    render(<CareerPaths />);
    await screen.findByRole("heading", { name: "Senior Data Analyst" });
    const group = (id: string) => document.querySelector(`[data-group="${id}"]`) as HTMLElement;
    expect(
      within(group("unconfirmed")).getByText(/You list Excel without a level/),
    ).toBeInTheDocument();
    expect(within(group("unconfirmed")).getByText(/without the detail needed/)).toBeInTheDocument();
    expect(within(group("gaps")).getByText("Degree in a quantitative field")).toBeInTheDocument();
    expect(within(group("met")).queryByText(/Excel/)).not.toBeInTheDocument();
    expect(
      within(group("met")).queryByText("Degree in a quantitative field"),
    ).not.toBeInTheDocument();
  });

  it("says paths are unavailable without an approved catalogue, and shows no fixture data", async () => {
    server.analysis = noCatalogueAnalysis;
    render(<CareerPaths />);
    expect(await screen.findByText("Career paths are not available yet")).toBeInTheDocument();
    expect(screen.getByText(/no approved role catalogue is configured/)).toBeInTheDocument();
    expect(screen.queryByText(/Test fixture data/)).not.toBeInTheDocument();
    expect(screen.queryByText("Insufficient information")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Add skill levels" })).toBeInTheDocument();
  });
});

describe("Career Home without an approved catalogue", () => {
  it("keeps the profile-only analysis and explains why paths are missing", async () => {
    server.analysis = noCatalogueAnalysis;
    render(<CareerOverview />);
    expect(await screen.findByText("Mid-level")).toBeInTheDocument();
    expect(screen.getByText(/no approved role catalogue is configured/)).toBeInTheDocument();
    expect(screen.queryByText(/Test fixture data/)).not.toBeInTheDocument();
  });
});
