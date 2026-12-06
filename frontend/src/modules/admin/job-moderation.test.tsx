import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { visibilityText, type ModerationJob, type ModerationJobDetail } from "./job-moderation";

const state = vi.hoisted(() => ({
  requests: [] as { method: string; path: string; body: unknown }[],
  denied: false,
  held: false,
  expired: false,
  holdId: "h1",
  holdReason: "Synthetic misleading salary",
  failPost: null as null | { status: number; code: string; message: string; fields?: unknown },
}));

const admin = { id: "a1", full_name: "Ada Admin" };

function row(): ModerationJob {
  return {
    id: "j1",
    title: "Synthetic Data Analyst",
    status: "published",
    effective_status: state.expired ? "expired" : "published",
    published_at: "2026-12-01T10:00:00Z",
    expires_at: "2027-01-01T00:00:00Z",
    organization: {
      id: "o1",
      name: "Acme Synthetic",
      status: "active",
      verification_status: "verified",
    },
    candidate_visible: !state.held && !state.expired,
    other_visibility_blockers: state.expired ? ["job_expired"] : [],
    hold: state.held
      ? {
          id: state.holdId,
          reason: state.holdReason,
          placed_at: "2026-12-05T10:00:00Z",
          placed_by: admin,
          lifted_at: null,
          lifted_by: null,
        }
      : null,
  };
}

function detail(): ModerationJobDetail {
  const base = row();
  return {
    ...base,
    description: "Synthetic description.",
    employment_type: "full_time",
    workplace_type: "hybrid",
    location_city: "Dubai",
    location_country: "AE",
    history: base.hold ? [base.hold] : [],
  };
}

vi.mock("@/lib/api/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/client")>();
  const fail = (status: number, body: { code: string; message: string; fields?: unknown }) =>
    Promise.reject(new actual.ApiError(status, body as never));
  return {
    ...actual,
    api: {
      get: (path: string) => {
        state.requests.push({ method: "GET", path, body: undefined });
        if (state.denied)
          return fail(403, { code: "permission_denied", message: "You do not have permission." });
        if (path.startsWith("/admin/jobs/")) return Promise.resolve(detail());
        if (path.includes("q=nothing")) return Promise.resolve({ jobs: [], truncated: false });
        return Promise.resolve({ jobs: [row()], truncated: false });
      },
      post: (path: string, body: Record<string, unknown>) => {
        state.requests.push({ method: "POST", path, body });
        if (state.failPost) return fail(state.failPost.status, state.failPost);
        if (path.endsWith("/hold")) state.held = true;
        if (path.endsWith("/lift")) {
          if (!state.held) return fail(409, { code: "invalid_transition", message: "Not held." });
          if (body.hold_id !== state.holdId)
            return fail(409, {
              code: "hold_changed",
              message: "The hold on this job has changed since you reviewed it.",
            });
          state.held = false;
        }
        return Promise.resolve(detail());
      },
    },
  };
});

const { JobModeration } = await import("./job-moderation");

beforeEach(() => {
  state.requests = [];
  state.denied = false;
  state.held = false;
  state.expired = false;
  state.holdId = "h1";
  state.holdReason = "Synthetic misleading salary";
  state.failPost = null;
  // jsdom has no showModal(); emulate what the browser does.
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  });
});

async function openJob() {
  render(<JobModeration />);
  const table = await screen.findByRole("table", { name: "Jobs for moderation" });
  fireEvent.click(within(table).getByRole("button", { name: "Synthetic Data Analyst" }));
  await screen.findByRole("heading", { name: "Synthetic Data Analyst" });
}

describe("Job moderation", () => {
  it("shows a notice and no data without the job-moderation permission", async () => {
    state.denied = true;
    render(<JobModeration />);
    expect(
      await screen.findByRole("heading", { name: "Job moderation permission required" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("shows an empty state when no job matches the search", async () => {
    render(<JobModeration />);
    await screen.findByRole("table", { name: "Jobs for moderation" });
    fireEvent.change(screen.getByLabelText("Job title or organization"), {
      target: { value: "nothing" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(await screen.findByRole("heading", { name: "No jobs match" })).toBeVisible();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("lists jobs with visibility and searches with filters", async () => {
    render(<JobModeration />);
    const table = await screen.findByRole("table", { name: "Jobs for moderation" });
    expect(within(table).getByText("Acme Synthetic")).toBeInTheDocument();
    expect(within(table).getByText("Visible to candidates")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Job title or organization"), {
      target: { value: " acme " },
    });
    fireEvent.change(screen.getByLabelText("Moderation"), { target: { value: "held" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() => {
      expect(state.requests.at(-1)?.path).toBe("/admin/jobs?q=acme&hold=held");
    });
  });

  it("requires a reason and confirmation before placing a hold", async () => {
    await openJob();
    fireEvent.click(screen.getByRole("button", { name: "Place hold" }));
    expect(screen.getByText("Give a reason for the hold.")).toBeInTheDocument();
    expect(state.requests.some((r) => r.method === "POST")).toBe(false);
    fireEvent.change(screen.getByLabelText(/Reason for the hold/), {
      target: { value: "  Synthetic misleading salary  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Place hold" }));
    const dialog = screen.getByRole("alertdialog", { name: "Place this job on hold?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Place hold" }));
    await screen.findByText("Hold placed. The job is hidden from candidates.");
    expect(state.requests.find((r) => r.method === "POST")).toEqual({
      method: "POST",
      path: "/admin/jobs/j1/hold",
      body: { reason: "Synthetic misleading salary" },
    });
    expect(screen.getByRole("heading", { name: "Active hold" })).toBeInTheDocument();
    const history = screen.getByRole("list", { name: "Moderation history" });
    expect(within(history).getByText(/Synthetic misleading salary/)).toBeInTheDocument();
  });

  it("lifts a hold after confirmation and says when the job stays hidden", async () => {
    state.held = true;
    state.expired = true;
    await openJob();
    expect(
      screen.getByText(/After lifting it stays hidden because the closing date has passed/),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Lift hold" }));
    const dialog = screen.getByRole("alertdialog", { name: "Lift the moderation hold?" });
    expect(within(dialog).getByText(/stays hidden/)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Lift hold" }));
    await screen.findByText(
      "Hold lifted. The job stays hidden because another visibility rule applies.",
    );
    expect(state.requests.at(-2)).toMatchObject({
      method: "POST",
      path: "/admin/jobs/j1/lift",
      body: { hold_id: "h1" },
    });
  });

  it("refuses a stale lift, shows the current hold and lifts it after a new confirmation", async () => {
    state.held = true;
    await openJob();
    fireEvent.click(screen.getByRole("button", { name: "Lift hold" }));
    const dialog = screen.getByRole("alertdialog", { name: "Lift the moderation hold?" });
    expect(within(dialog).getByText(/Synthetic misleading salary/)).toBeInTheDocument();
    // Meanwhile another moderator lifts hold h1 and places h2.
    state.holdId = "h2";
    state.holdReason = "Synthetic replacement reason";
    fireEvent.click(within(dialog).getByRole("button", { name: "Lift hold" }));
    expect(await screen.findByText(/has changed since you reviewed it/)).toBeInTheDocument();
    expect(state.requests.find((r) => r.path.endsWith("/lift"))?.body).toEqual({ hold_id: "h1" });
    expect(state.held).toBe(true);
    // The detail is refreshed to the current hold; confirming again sends its id.
    await waitFor(() => {
      expect(
        screen.getByText(/Placed .* Reason: Synthetic replacement reason/),
      ).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", { name: "Lift hold" }));
    const again = screen.getByRole("alertdialog", { name: "Lift the moderation hold?" });
    expect(within(again).getByText(/Synthetic replacement reason/)).toBeInTheDocument();
    fireEvent.click(within(again).getByRole("button", { name: "Lift hold" }));
    await screen.findByText("Hold lifted. The job is visible to candidates again.");
    expect(state.requests.filter((r) => r.path.endsWith("/lift")).at(-1)?.body).toEqual({
      hold_id: "h2",
    });
  });

  it("shows server errors and the notice when the grant is removed", async () => {
    await openJob();
    state.failPost = { status: 409, code: "invalid_transition", message: "Already on hold." };
    fireEvent.change(screen.getByLabelText(/Reason for the hold/), {
      target: { value: "Synthetic" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Place hold" }));
    fireEvent.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "Place hold" }),
    );
    expect(await screen.findByText("Already on hold.")).toBeInTheDocument();
    state.failPost = { status: 403, code: "permission_denied", message: "No permission." };
    fireEvent.click(screen.getByRole("button", { name: "Place hold" }));
    fireEvent.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "Place hold" }),
    );
    expect(
      await screen.findByRole("heading", { name: "Job moderation permission required" }),
    ).toBeInTheDocument();
  });
});

describe("visibilityText", () => {
  it("explains every visibility case", () => {
    state.held = false;
    state.expired = false;
    expect(visibilityText(row())).toBe("Visible to candidates.");
    state.held = true;
    expect(visibilityText(row())).toMatch(/Lifting it makes the job visible again/);
    state.held = false;
    state.expired = true;
    expect(visibilityText(row())).toBe(
      "Not visible to candidates because the closing date has passed.",
    );
  });
});
