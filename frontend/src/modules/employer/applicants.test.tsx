import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import type { SharedProfile } from "@/lib/applications/types";
import type { Applicant, ApplicantSummary, EmployerTransition } from "./applicants-api";

const JOB_ID = "11111111-1111-1111-1111-111111111111";
const APP_ID = "22222222-2222-2222-2222-222222222222";

const shared: SharedProfile = {
  version: 1,
  contact: {
    full_name: "Casey Candidate",
    email: "casey@example.test",
    phone: "+971 50 000 0000",
    city: "Dubai",
    country: "AE",
  },
  headline: "Data analyst",
  summary: "Synthetic summary.",
  experience: [],
  education: [],
  skills: [{ name: "SQL", proficiency: "advanced" }],
  languages: [],
  certifications: [],
  cover_note: "Synthetic cover note.",
};

const summary: ApplicantSummary = {
  id: APP_ID,
  status: "submitted",
  revision: 1,
  submitted_at: "2026-12-05T10:00:00Z",
  withdrawn_at: null,
  status_changed_at: "2026-12-05T10:00:00Z",
  candidate: { full_name: "Casey Candidate", headline: "Data analyst" },
};

const job = {
  id: JOB_ID,
  title: "Synthetic Data Analyst",
  status: "published",
  effective_status: "published",
} as const;

const applicant: Applicant = {
  ...summary,
  job,
  shared,
  allowed_transitions: ["in_review", "rejected"],
  notes: [],
  older_notes_omitted: 0,
};

const server = vi.hoisted(() => ({
  list: [] as ApplicantSummary[],
  detail: null as Applicant | null,
  listError: null as Error | null,
  detailError: null as Error | null,
  changeStatus: vi.fn(),
  addNote: vi.fn(),
  gets: 0,
}));

vi.mock("./applicants-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./applicants-api")>();
  return {
    ...actual,
    applicantsApi: {
      list: () =>
        server.listError
          ? Promise.reject(server.listError)
          : Promise.resolve({ job, applications: server.list }),
      get: () => {
        server.gets += 1;
        if (server.detailError) return Promise.reject(server.detailError);
        return server.detail
          ? Promise.resolve(server.detail)
          : Promise.reject(new ApiError(404, { code: "not_found", message: "Not found." }));
      },
      changeStatus: server.changeStatus,
      addNote: server.addNote,
    },
  };
});

const { ApplicantList, ApplicantDetail } = await import("./applicants");

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  });
  server.list = [summary];
  server.detail = applicant;
  server.listError = null;
  server.detailError = null;
  server.changeStatus.mockReset();
  server.addNote.mockReset();
  server.gets = 0;
});

describe("Applicant list", () => {
  it("lists applications with status and links to each", async () => {
    server.list = [
      summary,
      {
        ...summary,
        id: "33333333-3333-3333-3333-333333333333",
        status: "withdrawn",
        candidate: { full_name: "Sam Synthetic", headline: "" },
      },
    ];
    render(<ApplicantList jobId={JOB_ID} />);
    const table = await screen.findByRole("table", {
      name: "Applications to Synthetic Data Analyst",
    });
    expect(within(table).getByRole("link", { name: "Casey Candidate" })).toHaveAttribute(
      "href",
      `/employer/jobs/${JOB_ID}/applicants/${APP_ID}`,
    );
    expect(
      within(screen.getByRole("row", { name: /Casey Candidate/ })).getByText("Submitted"),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole("row", { name: /Sam Synthetic/ })).getByText("Withdrawn"),
    ).toBeInTheDocument();
  });

  it("labels the counts as the applications shown and flags a full page (latest 200)", async () => {
    server.list = [summary];
    const { unmount } = render(<ApplicantList jobId={JOB_ID} />);
    expect(await screen.findByText("Synthetic Data Analyst · 1 application shown")).toBeVisible();
    expect(screen.getByLabelText("Applications by status")).toHaveAccessibleDescription(
      "Counts of the 1 application shown.",
    );
    unmount();

    server.list = Array.from({ length: 200 }, (_, i) => ({
      ...summary,
      id: `00000000-0000-0000-0000-${String(i).padStart(12, "0")}`,
    }));
    render(<ApplicantList jobId={JOB_ID} />);
    expect(
      await screen.findByText("Synthetic Data Analyst · latest 200 applications shown"),
    ).toBeVisible();
    expect(screen.getByLabelText("Applications by status")).toHaveAccessibleDescription(
      "Counts of the 200 applications shown. Only the latest 200 applications are listed. " +
        "More may exist and are not counted here.",
    );
  });

  it("shows an empty state and the role refusal", async () => {
    server.list = [];
    const { unmount } = render(<ApplicantList jobId={JOB_ID} />);
    expect(await screen.findByText("No applications yet")).toBeInTheDocument();
    unmount();
    server.listError = new ApiError(403, { code: "permission_denied", message: "No." });
    render(<ApplicantList jobId={JOB_ID} />);
    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: "Applicant review is for owners and admins",
      }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to jobs" })).toHaveAttribute(
      "href",
      "/employer/jobs",
    );
  });
});

describe("Applicant detail", () => {
  it("shows the snapshot and only the allowed next steps", async () => {
    render(<ApplicantDetail jobId={JOB_ID} applicationId={APP_ID} />);
    expect(await screen.findByRole("heading", { name: "Casey Candidate", level: 1 })).toBeVisible();
    expect(screen.getByText("casey@example.test")).toBeInTheDocument();
    expect(screen.getByText("Synthetic cover note.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Start review" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reject" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Shortlist" })).not.toBeInTheDocument();
    expect(screen.getByText(/Never shown to the candidate/)).toBeInTheDocument();
  });

  it("sends the revision it saw with a status change", async () => {
    server.changeStatus.mockResolvedValue({
      ...applicant,
      status: "in_review",
      revision: 2,
      allowed_transitions: ["rejected", "shortlisted"],
    });
    render(<ApplicantDetail jobId={JOB_ID} applicationId={APP_ID} />);
    fireEvent.click(await screen.findByRole("button", { name: "Start review" }));
    expect(await screen.findByText("Status changed to In review.")).toBeInTheDocument();
    expect(server.changeStatus).toHaveBeenCalledWith(JOB_ID, APP_ID, "in_review", 1);
    expect(screen.getByRole("button", { name: "Shortlist" })).toBeInTheDocument();
  });

  it("rejects only after confirmation", async () => {
    server.changeStatus.mockResolvedValue({
      ...applicant,
      status: "rejected",
      revision: 2,
      allowed_transitions: [],
    });
    render(<ApplicantDetail jobId={JOB_ID} applicationId={APP_ID} />);
    fireEvent.click(await screen.findByRole("button", { name: "Reject" }));
    const dialog = screen.getByRole("alertdialog", { name: "Reject this application?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(server.changeStatus).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Reject" }));
    fireEvent.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "Reject" }),
    );
    expect(await screen.findByText(/This application was rejected/)).toBeInTheDocument();
    expect(server.changeStatus).toHaveBeenCalledWith(
      JOB_ID,
      APP_ID,
      "rejected" satisfies EmployerTransition,
      1,
    );
    expect(screen.queryByRole("button", { name: "Start review" })).not.toBeInTheDocument();
  });

  it.each(["stale_revision", "invalid_transition"])(
    "reloads the application after %s",
    async (code) => {
      server.changeStatus.mockRejectedValue(new ApiError(409, { code, message: "Conflict." }));
      render(<ApplicantDetail jobId={JOB_ID} applicationId={APP_ID} />);
      fireEvent.click(await screen.findByRole("button", { name: "Start review" }));
      server.detail = { ...applicant, status: "withdrawn", allowed_transitions: [] };
      expect(
        await screen.findByText(/The candidate withdrew this application/),
      ).toBeInTheDocument();
      expect(server.gets).toBe(2);
      expect(screen.queryByRole("button", { name: "Start review" })).not.toBeInTheDocument();
    },
  );

  it("adds an internal note and clears the form", async () => {
    server.addNote.mockResolvedValue({
      ...applicant,
      notes: [
        {
          id: "n1",
          body: "Strong SQL.",
          author: { id: "u1", full_name: "Olive Owner" },
          created_at: "2026-12-05T12:00:00Z",
        },
      ],
    });
    render(<ApplicantDetail jobId={JOB_ID} applicationId={APP_ID} />);
    const add = await screen.findByRole("button", { name: "Add note" });
    expect(add).toBeDisabled();
    const field = screen.getByLabelText("Add a note");
    fireEvent.change(field, { target: { value: "  Strong SQL.  " } });
    fireEvent.click(add);
    const notes = await screen.findByRole("list", { name: "Internal notes" });
    expect(within(notes).getByText("Strong SQL.")).toBeInTheDocument();
    expect(server.addNote).toHaveBeenCalledWith(JOB_ID, APP_ID, "Strong SQL.");
    await waitFor(() => {
      expect(field).toHaveValue("");
    });
  });

  it("shows not found outside the caller's scope", async () => {
    server.detail = null;
    render(<ApplicantDetail jobId={JOB_ID} applicationId={APP_ID} />);
    expect(
      await screen.findByRole("heading", { name: "Application not found" }),
    ).toBeInTheDocument();
  });

  it("keeps a note added after 200 others visible and says older notes are omitted", async () => {
    const old = Array.from({ length: 200 }, (_, i) => ({
      id: `old-${String(i)}`,
      body: `Old note ${String(i)}`,
      author: { id: "u1", full_name: "Olive Owner" },
      created_at: "2026-12-04T12:00:00Z",
    }));
    server.detail = { ...applicant, notes: old };
    server.addNote.mockResolvedValue({
      ...applicant,
      notes: [
        ...old.slice(1),
        {
          id: "n201",
          body: "Note 201, just added.",
          author: { id: "u1", full_name: "Olive Owner" },
          created_at: "2026-12-05T12:00:00Z",
        },
      ],
      older_notes_omitted: 1,
    });
    render(<ApplicantDetail jobId={JOB_ID} applicationId={APP_ID} />);
    await screen.findByText("Old note 199");
    expect(screen.queryByText(/older note/)).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Add a note"), {
      target: { value: "Note 201, just added." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add note" }));
    const notes = await screen.findByRole("list", { name: "Internal notes" });
    await waitFor(() => {
      expect(within(notes).getAllByRole("listitem").at(-1)).toHaveTextContent(
        "Note 201, just added.",
      );
    });
    expect(within(notes).queryByText("Old note 0")).not.toBeInTheDocument();
    expect(
      screen.getByText("Showing the newest 200 notes. 1 older note is not shown."),
    ).toBeInTheDocument();
  });
});

describe("Applicant review paused (Package 6A)", () => {
  const paused = () => new ApiError(403, { code: "organization_unverified", message: "Paused." });

  it("shows the paused state instead of the list", async () => {
    server.listError = paused();
    render(<ApplicantList jobId={JOB_ID} />);
    expect(await screen.findByText("Applicant review is paused")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Applicants", level: 1 })).toBeVisible();
    expect(screen.getByText(/verification was revoked/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to jobs" })).toHaveAttribute(
      "href",
      "/employer/jobs",
    );
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("shows the paused state instead of the application", async () => {
    server.detailError = paused();
    render(<ApplicantDetail jobId={JOB_ID} applicationId={APP_ID} />);
    expect(await screen.findByText("Applicant review is paused")).toBeInTheDocument();
    expect(screen.queryByText("casey@example.test")).toBeNull();
  });

  it("hides the application when a write is refused because review was paused", async () => {
    server.changeStatus.mockRejectedValue(paused());
    render(<ApplicantDetail jobId={JOB_ID} applicationId={APP_ID} />);
    fireEvent.click(await screen.findByRole("button", { name: "Start review" }));
    expect(await screen.findByText("Applicant review is paused")).toBeInTheDocument();
    expect(screen.queryByText("casey@example.test")).toBeNull();
    expect(screen.queryByRole("button", { name: "Start review" })).toBeNull();
  });
});
