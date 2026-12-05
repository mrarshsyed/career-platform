import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import type { Application } from "./applications-api";
import { APPLICATION_ID, application } from "./applications-fixtures.test-data";

const server = vi.hoisted(() => ({
  list: [] as Application[],
  detail: null as Application | null,
  withdraw: vi.fn(),
}));

vi.mock("./applications-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./applications-api")>();
  return {
    ...actual,
    applicationsApi: {
      list: () => Promise.resolve({ applications: server.list }),
      get: () =>
        server.detail
          ? Promise.resolve(server.detail)
          : Promise.reject(new ApiError(404, { code: "not_found", message: "Not found." })),
      withdraw: server.withdraw,
    },
  };
});

const { ApplicationList, ApplicationDetail } = await import("./applications");

beforeEach(() => {
  // jsdom has no showModal(); emulate what the browser does.
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  });
  server.list = [application];
  server.detail = application;
  server.withdraw.mockReset();
});

describe("Applications", () => {
  it("lists the candidate's applications with status", async () => {
    server.list = [
      application,
      {
        ...application,
        id: "44444444-4444-4444-4444-444444444444",
        status: "withdrawn",
        withdrawn_at: "2026-12-06T10:00:00Z",
        job_available: false,
        job: { ...application.job, title: "Synthetic Closed Role" },
      },
    ];
    render(<ApplicationList />);
    const list = await screen.findByRole("list", { name: "Your applications" });
    expect(within(list).getByRole("link", { name: "Synthetic Data Analyst" })).toHaveAttribute(
      "href",
      `/career/applications/${APPLICATION_ID}`,
    );
    expect(within(list).getByText("Submitted")).toBeInTheDocument();
    expect(within(list).getByText("Withdrawn")).toBeInTheDocument();
    expect(within(list).getByText(/The job is no longer open/)).toBeInTheDocument();
  });

  it("shows an empty state", async () => {
    server.list = [];
    render(<ApplicationList />);
    expect(await screen.findByText("No applications yet")).toBeInTheDocument();
  });

  it("shows exactly what was shared", async () => {
    render(<ApplicationDetail applicationId={APPLICATION_ID} justSubmitted />);
    expect(await screen.findByText("Your application was submitted.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "What you shared" })).toBeInTheDocument();
    expect(screen.getByText("Synthetic note.")).toBeInTheDocument();
    expect(screen.getByText("casey@example.test")).toBeInTheDocument();
    expect(screen.getByText(/Later profile changes do not change it/)).toBeInTheDocument();
  });

  it("withdraws only after confirmation", async () => {
    server.withdraw.mockResolvedValue({
      ...application,
      status: "withdrawn",
      withdrawn_at: "2026-12-06T10:00:00Z",
    });
    render(<ApplicationDetail applicationId={APPLICATION_ID} />);
    fireEvent.click(await screen.findByRole("button", { name: "Withdraw application" }));
    const dialog = screen.getByRole("alertdialog", { name: "Withdraw this application?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(server.withdraw).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Withdraw application" }));
    fireEvent.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "Withdraw" }),
    );
    expect(await screen.findByText("Your application was withdrawn.")).toBeInTheDocument();
    expect(server.withdraw).toHaveBeenCalledWith(APPLICATION_ID);
    expect(screen.queryByRole("button", { name: "Withdraw application" })).not.toBeInTheDocument();
    expect(screen.getByText(/A job can be applied to once/)).toBeInTheDocument();
  });

  it("shows not found for an application that is not the candidate's", async () => {
    server.detail = null;
    render(<ApplicationDetail applicationId={APPLICATION_ID} />);
    expect(
      await screen.findByRole("heading", { name: "Application not found" }),
    ).toBeInTheDocument();
  });

  it("shows the employer's review status and still allows withdrawal (Package 5C)", async () => {
    server.list = [
      { ...application, status: "in_review", status_changed_at: "2026-12-07T10:00:00Z" },
      {
        ...application,
        id: "55555555-5555-5555-5555-555555555555",
        status: "shortlisted",
        job: { ...application.job, title: "Synthetic Shortlisted Role" },
      },
      {
        ...application,
        id: "66666666-6666-6666-6666-666666666666",
        status: "rejected",
        job: { ...application.job, title: "Synthetic Rejected Role" },
      },
    ];
    const { unmount } = render(<ApplicationList />);
    const list = await screen.findByRole("list", { name: "Your applications" });
    expect(within(list).getByText("In review")).toBeInTheDocument();
    expect(within(list).getByText("Shortlisted")).toBeInTheDocument();
    expect(within(list).getByText("Not selected")).toBeInTheDocument();
    expect(within(list).getAllByText(/Updated/)).toHaveLength(3); // every status the employer set
    unmount();

    server.detail = { ...application, status: "in_review" };
    server.withdraw.mockResolvedValue({
      ...application,
      status: "withdrawn",
      withdrawn_at: "2026-12-08T10:00:00Z",
    });
    render(<ApplicationDetail applicationId={APPLICATION_ID} />);
    expect(await screen.findByText("In review")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Withdraw application" }));
    fireEvent.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "Withdraw" }),
    );
    expect(await screen.findByText("Your application was withdrawn.")).toBeInTheDocument();
  });

  it("offers no withdrawal once not selected", async () => {
    server.detail = { ...application, status: "rejected" };
    render(<ApplicationDetail applicationId={APPLICATION_ID} />);
    expect(await screen.findByText("Not selected")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Withdraw application" })).not.toBeInTheDocument();
    expect(screen.getByText(/The employer did not select this application/)).toBeInTheDocument();
  });

  it("shows the new status when the employer acted first", async () => {
    server.detail = application;
    server.withdraw.mockRejectedValue(
      new ApiError(409, { code: "invalid_transition", message: "Closed." }),
    );
    render(<ApplicationDetail applicationId={APPLICATION_ID} />);
    fireEvent.click(await screen.findByRole("button", { name: "Withdraw application" }));
    server.detail = { ...application, status: "rejected" };
    fireEvent.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "Withdraw" }),
    );
    expect(await screen.findByText(/can no longer be withdrawn/)).toBeInTheDocument();
    expect(await screen.findByText("Not selected")).toBeInTheDocument();
  });
});
