import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import type { EmployerJob, JobPermissions, JobsContext } from "./jobs-api";

const server = vi.hoisted(() => ({
  context: null as JobsContext | null,
  job: null as EmployerJob | null,
  published: [] as { id: string; revision: number }[],
  updates: [] as unknown[],
  updateError: null as Error | null,
  listError: null as Error | null,
  push: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: server.push }) }));

vi.mock("./jobs-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./jobs-api")>();
  return {
    ...actual,
    jobsApi: {
      list: () =>
        server.listError ? Promise.reject(server.listError) : Promise.resolve(server.context),
      options: () =>
        Promise.resolve({
          countries: [{ code: "AE", name: "United Arab Emirates" }],
          currencies: [{ code: "AED", name: "UAE Dirham" }],
        }),
      get: () => Promise.resolve(server.job),
      create: (fields: { title: string }) =>
        Promise.resolve({ ...server.job, id: "new-id", title: fields.title }),
      update: (_id: string, revision: number, fields: unknown) => {
        server.updates.push({ revision, fields });
        if (server.updateError) return Promise.reject(server.updateError);
        return Promise.resolve({ ...server.job, revision: revision + 1 });
      },
      publish: (id: string, revision: number) => {
        server.published.push({ id, revision });
        const job = server.job as EmployerJob;
        return Promise.resolve({
          ...job,
          status: "published",
          effective_status: "published",
          visible: true,
          revision: revision + 1,
        });
      },
      close: () => Promise.reject(new Error("not used")),
    },
  };
});

const { JobList } = await import("./job-list");
const { JobEditor } = await import("./job-editor");

const OWNER: JobPermissions = {
  create: true,
  edit_draft: true,
  edit_published: true,
  publish: true,
  close: true,
  view_applicants: true,
  applicant_review_paused: false,
};
const RECRUITER: JobPermissions = {
  create: true,
  edit_draft: true,
  edit_published: false,
  publish: false,
  close: false,
  view_applicants: false,
  applicant_review_paused: false,
};

const draft: EmployerJob = {
  id: "11111111-1111-1111-1111-111111111111",
  status: "draft",
  effective_status: "draft",
  visible: false,
  revision: 2,
  title: "Synthetic Data Analyst",
  description: "A synthetic job description that is long enough to be published here.",
  employment_type: "full_time",
  workplace_type: "hybrid",
  location_city: "Dubai",
  location_country: "AE",
  salary_min: null,
  salary_max: null,
  salary_currency: "",
  salary_period: "",
  internal_reference: "REQ-1",
  expires_at: "2027-01-10T23:59:59Z",
  created_at: "2026-12-01T10:00:00Z",
  updated_at: "2026-12-02T10:00:00Z",
  published_at: null,
  closed_at: null,
  created_by: null,
  updated_by: null,
  published_by: null,
  closed_by: null,
  missing_for_publish: [],
  moderation_hold: null,
};

function context(verified: boolean, permissions: JobPermissions, jobs = [draft]): JobsContext {
  return {
    organization: {
      id: "o1",
      name: "Acme",
      slug: "acme",
      verification_status: verified ? "verified" : "unverified",
      verified_at: verified ? "2026-12-01T00:00:00Z" : null,
    },
    role: "owner",
    permissions,
    jobs,
  };
}

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  });
  server.context = context(true, OWNER);
  server.job = draft;
  server.published = [];
  server.updates = [];
  server.updateError = null;
  server.listError = null;
  server.push.mockReset();
});

describe("JobList", () => {
  it("summarises the loaded jobs and names each row's status and visibility", async () => {
    const live: EmployerJob = {
      ...draft,
      id: "22222222-2222-2222-2222-222222222222",
      title: "Synthetic Designer",
      status: "published",
      effective_status: "published",
      visible: true,
    };
    server.context = context(true, OWNER, [draft, live]);
    render(<JobList />);
    const tiles = await screen.findByLabelText("Job summary");
    expect(within(tiles).getByText("Drafts").nextSibling).toHaveTextContent("1");
    expect(within(tiles).getByText("Visible to candidates").nextSibling).toHaveTextContent("1");
    const row = screen.getByRole("row", { name: /Synthetic Designer/ });
    expect(within(row).getByText("Published")).toBeInTheDocument();
    expect(within(row).getByText("Visible to candidates")).toBeInTheDocument();
    expect(within(row).getByText("Dubai, AE · Ref. REQ-1")).toBeInTheDocument();
  });

  it("says the job counts cover only the jobs shown, and that a full page may omit some", async () => {
    server.context = context(
      true,
      OWNER,
      Array.from({ length: 200 }, (_, i) => ({ ...draft, id: `job-${String(i)}` })),
    );
    render(<JobList />);
    const tiles = await screen.findByLabelText("Job summary");
    expect(within(tiles).getByText("Drafts").nextSibling).toHaveTextContent("200");
    expect(tiles).toHaveAccessibleDescription(
      "Counts of the 200 jobs shown. Only the latest 200 jobs are listed. " +
        "More may exist and are not counted here.",
    );
  });

  it("offers a retry when the jobs cannot be loaded", async () => {
    server.listError = new ApiError(503, { code: "server_error", message: "Down." });
    render(<JobList />);
    expect(await screen.findByRole("heading", { name: "Jobs could not be loaded" })).toBeVisible();
    expect(screen.getByRole("alert")).toHaveTextContent("Something went wrong on our side.");
    server.listError = null;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("table", { name: "Jobs at Acme" })).toBeInTheDocument();
  });

  it("shows the unverified notice and still offers drafting", async () => {
    server.context = context(false, OWNER);
    render(<JobList />);
    expect(await screen.findByText("Your organization is not verified yet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create draft" })).toBeInTheDocument();
    const table = screen.getByRole("table", { name: "Jobs at Acme" });
    expect(within(table).getByRole("link", { name: "Synthetic Data Analyst" })).toHaveAttribute(
      "href",
      `/employer/jobs/${draft.id}`,
    );
    expect(within(table).getByText("Draft")).toBeInTheDocument();
  });

  it("creates a draft and opens it", async () => {
    render(<JobList />);
    fireEvent.change(await screen.findByLabelText(/Job title/), {
      target: { value: "New role" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create draft" }));
    await waitFor(() => {
      expect(server.push).toHaveBeenCalledWith("/employer/jobs/new-id");
    });
  });

  it("marks a job held by platform moderation", async () => {
    const held: EmployerJob = {
      ...draft,
      status: "published",
      effective_status: "published",
      moderation_hold: { held: true, held_at: "2026-12-04T10:00:00Z" },
    };
    server.context = context(true, OWNER, [held]);
    render(<JobList />);
    const table = await screen.findByRole("table", { name: "Jobs at Acme" });
    expect(within(table).getByText("On hold by moderation")).toBeInTheDocument();
  });

  it("hides drafting from read-only roles", async () => {
    server.context = context(true, { ...RECRUITER, create: false, edit_draft: false }, []);
    render(<JobList />);
    expect(await screen.findByText("No jobs yet")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Create draft" })).toBeNull();
  });
});

describe("JobEditor", () => {
  it("disables publishing while the organization is unverified", async () => {
    server.context = context(false, OWNER);
    render(<JobEditor jobId={draft.id} />);
    const publish = await screen.findByRole("button", { name: "Publish" });
    expect(publish).toBeDisabled();
    expect(screen.getByText("Your organization is not verified yet")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save draft" })).toBeInTheDocument();
  });

  it("publishes after confirmation with the current revision", async () => {
    render(<JobEditor jobId={draft.id} />);
    fireEvent.click(await screen.findByRole("button", { name: "Publish" }));
    const dialog = screen.getByRole("alertdialog", { name: "Publish this job?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Publish" }));
    expect(await screen.findByText("Job published.")).toBeInTheDocument();
    expect(server.published).toEqual([{ id: draft.id, revision: 2 }]);
    expect(screen.getByText(/Visible to candidates until/)).toBeInTheDocument();
  });

  it("offers recruiters drafting only", async () => {
    server.context = context(true, RECRUITER);
    render(<JobEditor jobId={draft.id} />);
    expect(await screen.findByRole("button", { name: "Save draft" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Publish" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Discard draft" })).toBeNull();
    expect(
      screen.getByText("An owner or admin of your organization publishes jobs."),
    ).toBeVisible();
  });

  it("replaces the Applicants link with a paused note when verification is revoked", async () => {
    const published = {
      ...draft,
      status: "published",
      effective_status: "published",
      visible: false,
    } as const;
    server.job = published;
    server.context = context(
      false,
      { ...OWNER, view_applicants: false, applicant_review_paused: true },
      [published],
    );
    render(<JobEditor jobId={draft.id} />);
    expect(
      await screen.findByText(
        "Applicant review is paused until your organization is verified again.",
      ),
    ).toBeVisible();
    expect(screen.queryByRole("link", { name: "Applicants" })).toBeNull();
  });

  it("explains a moderation hold without a reason", async () => {
    server.job = {
      ...draft,
      status: "published",
      effective_status: "published",
      moderation_hold: { held: true, held_at: "2026-12-04T10:00:00Z" },
    };
    render(<JobEditor jobId={draft.id} />);
    expect(await screen.findByText("On hold by platform moderation")).toBeInTheDocument();
    expect(
      screen.getByText("On hold by platform moderation: not visible to candidates."),
    ).toBeInTheDocument();
    expect(screen.getByText(/do not lift the hold/)).toBeInTheDocument();
  });

  it("shows the Applicants link to verified owners", async () => {
    server.job = { ...draft, status: "published", effective_status: "published", visible: true };
    render(<JobEditor jobId={draft.id} />);
    expect(await screen.findByRole("link", { name: "Applicants" })).toHaveAttribute(
      "href",
      `/employer/jobs/${draft.id}/applicants`,
    );
    expect(screen.queryByText(/Applicant review is paused/)).toBeNull();
  });

  it("makes a published job read-only for recruiters", async () => {
    server.context = context(true, RECRUITER);
    server.job = { ...draft, status: "published", effective_status: "published", visible: true };
    render(<JobEditor jobId={draft.id} />);
    expect(await screen.findByLabelText(/Job title/)).toBeDisabled();
    expect(screen.queryByRole("button", { name: /Save/ })).toBeNull();
  });

  it("shows field errors from the backend", async () => {
    server.updateError = new ApiError(400, {
      code: "invalid_request",
      message: "The request is invalid.",
      fields: { salary_max: ["Must not be less than the minimum."] },
    });
    render(<JobEditor jobId={draft.id} />);
    fireEvent.change(await screen.findByLabelText(/Minimum salary/), { target: { value: "10" } });
    fireEvent.click(screen.getByRole("button", { name: "Save draft" }));
    expect(await screen.findByText("Must not be less than the minimum.")).toBeInTheDocument();
    expect(server.updates).toHaveLength(1);
  });

  it("shows a not-found state for another organization's job", async () => {
    server.job = null;
    const { jobsApi } = await import("./jobs-api");
    vi.spyOn(jobsApi, "get").mockRejectedValueOnce(
      new ApiError(404, { code: "not_found", message: "Not found." }),
    );
    render(<JobEditor jobId={draft.id} />);
    expect(await screen.findByRole("heading", { name: "Job not found" })).toBeInTheDocument();
  });
});
