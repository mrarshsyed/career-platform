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
});
