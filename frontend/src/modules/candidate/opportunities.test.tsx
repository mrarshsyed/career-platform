import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { APPLICATION_ID, job } from "./applications-fixtures.test-data";
import type { CandidateJob } from "./jobs-api";

const server = vi.hoisted(() => ({
  jobs: [] as CandidateJob[],
  detail: null as CandidateJob | null,
}));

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

beforeEach(() => {
  server.jobs = [job];
  server.detail = job;
});

describe("Opportunities", () => {
  it("lists visible jobs with a per-condition comparison and no score", async () => {
    const { container } = render(<OpportunityList />);
    expect(await screen.findByRole("link", { name: "Synthetic Data Analyst" })).toHaveAttribute(
      "href",
      `/career/opportunities/${job.id}`,
    );
    expect(screen.getByText(/not scored or ranked/)).toBeInTheDocument();
    expect(screen.getByText("10,000 AED – 15,000 AED per month")).toBeInTheDocument();
    expect(screen.getByText("Closes 31 Dec 2026")).toBeInTheDocument();
    const summary = screen.getByRole("list", { name: "Compared with your profile" });
    expect(within(summary).getByText("Fits your preference")).toBeInTheDocument();
    expect(within(summary).getByText("Below your expectation")).toBeInTheDocument();
    // No aggregate: no percentages, scores or likelihoods anywhere.
    expect(container.textContent).not.toMatch(/%|score:|likelihood|probability/i);
  });

  it("shows an empty state without sample data", async () => {
    server.jobs = [];
    render(<OpportunityList />);
    expect(await screen.findByText("No open jobs right now")).toBeInTheDocument();
  });

  it("shows the job detail with supporting facts, missing information and the apply step", async () => {
    render(<OpportunityDetail jobId={job.id} />);
    expect(
      await screen.findByRole("heading", { level: 1, name: "Synthetic Data Analyst" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Synthetic description.")).toBeInTheDocument();
    const aspects = screen.getByRole("list", { name: "Comparison with your profile" });
    expect(within(aspects).getByText("Preferred work arrangements")).toBeInTheDocument();
    expect(within(aspects).getByText("Remote, Hybrid")).toBeInTheDocument();
    expect(within(aspects).getByText("Not stated by the employer")).toBeInTheDocument();
    expect(
      screen.getByText(/Add desired roles or a target role to compare job titles/),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Update your profile" })).toHaveAttribute(
      "href",
      "/career/profile",
    );
    expect(screen.getByRole("link", { name: "Review and apply" })).toHaveAttribute(
      "href",
      `/career/opportunities/${job.id}/apply`,
    );
  });

  it("shows a remote job's listed location without claiming eligibility", async () => {
    server.detail = {
      ...job,
      comparison: {
        ...job.comparison,
        aspects: [
          {
            aspect: "location",
            status: "remote_eligibility_unspecified",
            job_value: { city: "Dubai", country: "AE" },
            facts: [],
            text: "This job is remote. The employer lists its location as Dubai, United Arab Emirates and has not stated where candidates may work from, so whether your location is eligible is unspecified.",
          },
        ],
      },
    };
    render(<OpportunityDetail jobId={job.id} />);
    const aspects = await screen.findByRole("list", { name: "Comparison with your profile" });
    expect(within(aspects).getByText("Remote: eligible locations not stated")).toBeInTheDocument();
    expect(within(aspects).getByText(/lists its location as Dubai/)).toBeInTheDocument();
    expect(aspects.textContent).not.toMatch(/no move/i);
  });

  it("links to the existing application instead of applying again", async () => {
    server.detail = { ...job, application: { id: APPLICATION_ID, status: "withdrawn" } };
    render(<OpportunityDetail jobId={job.id} />);
    expect(
      await screen.findByText("You withdrew your application to this job"),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View your application" })).toHaveAttribute(
      "href",
      `/career/applications/${APPLICATION_ID}`,
    );
    expect(screen.queryByRole("link", { name: "Review and apply" })).not.toBeInTheDocument();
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

  it("shows visitors the job without a comparison, and applying through sign-in", async () => {
    const publicJob: Record<string, unknown> = { ...job };
    delete publicJob.comparison;
    delete publicJob.application;
    server.jobs = [publicJob as unknown as CandidateJob];
    server.detail = publicJob as unknown as CandidateJob;
    const list = render(<OpportunityList audience="public" />);
    expect(await screen.findByRole("link", { name: "Synthetic Data Analyst" })).toHaveAttribute(
      "href",
      `/jobs/${job.id}`,
    );
    expect(screen.queryByRole("list", { name: "Compared with your profile" })).toBeNull();
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/sign-in?next=/career/opportunities",
    );
    list.unmount();

    render(<OpportunityDetail jobId={job.id} audience="public" />);
    expect(
      await screen.findByRole("heading", { level: 1, name: "Synthetic Data Analyst" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Compared with your profile")).toBeNull();
    expect(screen.getByRole("link", { name: "Sign in to apply" })).toHaveAttribute(
      "href",
      `/sign-in?next=${encodeURIComponent(`/career/opportunities/${job.id}/apply`)}`,
    );
    expect(screen.getByRole("link", { name: "Create an account" })).toHaveAttribute(
      "href",
      `/register?job=${job.id}`,
    );
    expect(screen.queryByRole("link", { name: "Review and apply" })).toBeNull();
  });

  it("labels every application status on the job list", async () => {
    server.jobs = [{ ...job, application: { id: APPLICATION_ID, status: "shortlisted" } }];
    render(<OpportunityList />);
    expect(await screen.findByText("Shortlisted")).toBeInTheDocument();
    expect(screen.queryByText(/withdrawn/i)).toBeNull();
  });
});
