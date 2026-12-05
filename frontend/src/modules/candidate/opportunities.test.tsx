import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import type { PublicJob } from "./jobs-api";

const server = vi.hoisted(() => ({ jobs: [] as PublicJob[], detail: null as PublicJob | null }));

vi.mock("./jobs-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./jobs-api")>();
  return {
    ...actual,
    publicJobsApi: {
      list: () => Promise.resolve({ jobs: server.jobs, page: 1, page_size: 20, has_next: false }),
      get: () =>
        server.detail
          ? Promise.resolve(server.detail)
          : Promise.reject(new ApiError(404, { code: "not_found", message: "Not found." })),
    },
  };
});

const { OpportunityList, OpportunityDetail } = await import("./opportunities");

const job: PublicJob = {
  id: "22222222-2222-2222-2222-222222222222",
  title: "Synthetic Data Analyst",
  description: "Synthetic description.",
  employment_type: "full_time",
  workplace_type: "remote",
  location: { city: "Dubai", country: "AE" },
  salary: { min: "10000.00", max: "15000.00", currency: "AED", period: "monthly" },
  organization: { name: "Acme" },
  published_at: "2026-12-01T10:00:00Z",
  expires_at: "2026-12-31T23:59:59Z",
};

beforeEach(() => {
  server.jobs = [job];
  server.detail = job;
});

describe("Opportunities", () => {
  it("lists visible jobs and says matching is not available", async () => {
    render(<OpportunityList />);
    expect(await screen.findByRole("link", { name: "Synthetic Data Analyst" })).toHaveAttribute(
      "href",
      `/career/opportunities/${job.id}`,
    );
    expect(screen.getByText(/Matching them to your profile/)).toBeInTheDocument();
    expect(screen.getByText("10,000 AED – 15,000 AED per month")).toBeInTheDocument();
    expect(screen.getByText("Closes 31 Dec 2026")).toBeInTheDocument();
  });

  it("shows an empty state without sample data", async () => {
    server.jobs = [];
    render(<OpportunityList />);
    expect(await screen.findByText("No open jobs right now")).toBeInTheDocument();
  });

  it("shows the job detail", async () => {
    render(<OpportunityDetail jobId={job.id} />);
    expect(
      await screen.findByRole("heading", { level: 1, name: "Synthetic Data Analyst" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Synthetic description.")).toBeInTheDocument();
  });

  it("shows a not-available state for a job that is no longer visible", async () => {
    server.detail = null;
    render(<OpportunityDetail jobId={job.id} />);
    expect(
      await screen.findByRole("heading", { name: "This job is not available" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See open jobs" })).toHaveAttribute(
      "href",
      "/career/opportunities",
    );
  });
});
