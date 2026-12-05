import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import type { ApplicationPreview } from "./applications-api";
import { APPLICATION_ID, application, JOB_ID, preview } from "./applications-fixtures.test-data";

const server = vi.hoisted(() => ({
  push: vi.fn(),
  previews: [] as (ApplicationPreview | Error)[],
  submit: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: server.push }) }));

vi.mock("./applications-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./applications-api")>();
  return {
    ...actual,
    applicationsApi: {
      preview: () => {
        const next = server.previews.length > 1 ? server.previews.shift() : server.previews[0];
        return next instanceof Error ? Promise.reject(next) : Promise.resolve(next);
      },
      submit: server.submit,
    },
  };
});

const { ApplyReview } = await import("./apply");

beforeEach(() => {
  server.push.mockReset();
  server.submit.mockReset();
  server.previews = [preview];
});

function confirmBox() {
  return screen.getByRole("checkbox", { name: /I have reviewed the information above/ });
}

function submitButton() {
  return screen.getByRole("button", { name: "Submit application" });
}

describe("Apply review", () => {
  it("shows everything that will be shared and what is not", async () => {
    render(<ApplyReview jobId={JOB_ID} />);
    await screen.findByRole("heading", { name: "What will be shared" });
    expect(screen.getByText("Casey Candidate")).toBeInTheDocument();
    expect(screen.getByText("casey@example.test")).toBeInTheDocument();
    expect(screen.getByText("Analyst · Example Co")).toBeInTheDocument();
    expect(screen.getByText("Dubai · 2022-01 to Present")).toBeInTheDocument();
    expect(screen.getByText("SQL")).toBeInTheDocument();
    for (const section of ["Education", "Languages", "Certifications"]) {
      expect(screen.getByRole("heading", { name: section })).toBeInTheDocument();
    }
    expect(
      screen.getByText(/Empty in your profile and shared as empty: Phone, Education/),
    ).toBeInTheDocument();
    expect(screen.getByText(/salary expectation, job-search status/)).toBeInTheDocument();
  });

  it("requires explicit confirmation and submits the reviewed revision", async () => {
    server.submit.mockResolvedValue(application);
    render(<ApplyReview jobId={JOB_ID} />);
    await screen.findByRole("heading", { name: "What will be shared" });
    expect(submitButton()).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/Cover note/), {
      target: { value: "  Synthetic note.  " },
    });
    fireEvent.click(confirmBox());
    expect(submitButton()).toBeEnabled();
    fireEvent.click(submitButton());
    await waitFor(() => {
      expect(server.push).toHaveBeenCalledWith(
        `/career/applications/${APPLICATION_ID}?submitted=1`,
      );
    });
    expect(server.submit).toHaveBeenCalledWith(
      JOB_ID,
      { profileRevision: 7, jobRevision: 3 },
      "Synthetic note.",
    );
  });

  it("reloads the review when the profile changed since it was loaded", async () => {
    server.previews = [
      preview,
      { ...preview, profile_revision: 8, shared: { ...preview.shared, headline: "New headline" } },
    ];
    server.submit.mockRejectedValue(
      new ApiError(409, { code: "stale_revision", message: "Changed." }),
    );
    render(<ApplyReview jobId={JOB_ID} />);
    await screen.findByRole("heading", { name: "What will be shared" });
    fireEvent.click(confirmBox());
    fireEvent.click(submitButton());
    expect(await screen.findByText("New headline")).toBeInTheDocument();
    expect(
      screen.getByText(/Your profile changed after this review was loaded/),
    ).toBeInTheDocument();
    expect(confirmBox()).not.toBeChecked();
    expect(server.push).not.toHaveBeenCalled();
  });

  it("refreshes the review when the employer changed the job, keeping the cover note", async () => {
    server.previews = [
      preview,
      {
        ...preview,
        job_revision: 4,
        job: { ...preview.job, title: "Synthetic Data Analyst II" },
      },
    ];
    server.submit
      .mockRejectedValueOnce(new ApiError(409, { code: "job_changed", message: "Changed." }))
      .mockResolvedValueOnce(application);
    render(<ApplyReview jobId={JOB_ID} />);
    await screen.findByRole("heading", { name: "What will be shared" });
    fireEvent.change(screen.getByLabelText(/Cover note/), {
      target: { value: "Synthetic note." },
    });
    fireEvent.click(confirmBox());
    fireEvent.click(submitButton());
    expect(
      await screen.findByRole("heading", { level: 1, name: "Apply: Synthetic Data Analyst II" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/The employer changed this job after this review/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Cover note/)).toHaveValue("Synthetic note.");
    expect(confirmBox()).not.toBeChecked();
    expect(submitButton()).toBeDisabled();
    expect(server.push).not.toHaveBeenCalled();
    // Confirming again sends the refreshed job revision.
    fireEvent.click(confirmBox());
    fireEvent.click(submitButton());
    await waitFor(() => {
      expect(server.push).toHaveBeenCalledWith(
        `/career/applications/${APPLICATION_ID}?submitted=1`,
      );
    });
    expect(server.submit).toHaveBeenLastCalledWith(
      JOB_ID,
      { profileRevision: 7, jobRevision: 4 },
      "Synthetic note.",
    );
  });

  it("goes to the existing application on a duplicate", async () => {
    server.submit.mockRejectedValue(
      new ApiError(409, {
        code: "already_applied",
        message: "Already applied.",
        fields: { application_id: APPLICATION_ID } as unknown as Record<string, string[]>,
      }),
    );
    render(<ApplyReview jobId={JOB_ID} />);
    await screen.findByRole("heading", { name: "What will be shared" });
    fireEvent.click(confirmBox());
    fireEvent.click(submitButton());
    await waitFor(() => {
      expect(server.push).toHaveBeenCalledWith(`/career/applications/${APPLICATION_ID}`);
    });
  });

  it("says nothing was submitted when the job closed meanwhile", async () => {
    server.submit.mockRejectedValue(new ApiError(404, { code: "not_found", message: "Gone." }));
    render(<ApplyReview jobId={JOB_ID} />);
    await screen.findByRole("heading", { name: "What will be shared" });
    fireEvent.click(confirmBox());
    fireEvent.click(submitButton());
    expect(
      await screen.findByRole("heading", { name: "This job is not available" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/No application was submitted/)).toBeInTheDocument();
  });

  it("does not offer a second application", async () => {
    server.previews = [
      { ...preview, existing_application: { id: APPLICATION_ID, status: "submitted" } },
    ];
    render(<ApplyReview jobId={JOB_ID} />);
    const notice = await screen.findByText("You have already applied to this job");
    expect(
      within(notice.closest("div")?.parentElement ?? document.body).getByRole("link"),
    ).toHaveAttribute("href", `/career/applications/${APPLICATION_ID}`);
    expect(screen.queryByRole("button", { name: "Submit application" })).not.toBeInTheDocument();
  });

  it("blocks applying without a full name", async () => {
    server.previews = [
      {
        ...preview,
        shared: { ...preview.shared, contact: { ...preview.shared.contact, full_name: "" } },
      },
    ];
    render(<ApplyReview jobId={JOB_ID} />);
    expect(await screen.findByText(/Add your full name to your/)).toBeInTheDocument();
    expect(confirmBox()).toBeDisabled();
    expect(submitButton()).toBeDisabled();
  });
});
