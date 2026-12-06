import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  AccountStatusBadge,
  CandidateVisibilityBadge,
  JobStatusBadge,
  VerificationBadge,
  type JobEffectiveStatus,
} from "@/components/jobs/status-badges";
import { LoadError } from "@/components/states/load-error";
import { ConfirmDialog } from "./dialog";
import { StatTiles } from "./stat-tiles";
import { Table, TableBody, TableCell, TableHead, TableHeaderCell, TableRow } from "./table";

/** Shared layer for the employer and Super Admin screens (launch parity checkpoint). */

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  });
});

function sample(stack: boolean) {
  return render(
    <Table caption="Synthetic jobs" stack={stack}>
      <TableHead>
        <TableRow>
          <TableHeaderCell>Job</TableHeaderCell>
          <TableHeaderCell>Status</TableHeaderCell>
        </TableRow>
      </TableHead>
      <TableBody>
        <TableRow>
          <TableCell primary label="Job">
            Synthetic Analyst
          </TableCell>
          <TableCell label="Status">Published</TableCell>
        </TableRow>
      </TableBody>
    </Table>,
  );
}

describe("Table", () => {
  it("keeps table semantics with explicit roles when rows stack on narrow screens", () => {
    sample(true);
    const table = screen.getByRole("table", { name: "Synthetic jobs" });
    expect(table).toHaveAttribute("role", "table");
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((h) => h.textContent),
    ).toEqual(["Job", "Status"]);
    const cell = within(table).getByRole("cell", { name: "Published" });
    // The narrow-screen column name is hidden from assistive technology.
    expect(within(cell).getByText("Status")).toHaveAttribute("aria-hidden", "true");
    // The primary cell shows no column name.
    expect(
      within(within(table).getByRole("cell", { name: "Synthetic Analyst" })).queryByText("Job"),
    ).toBeNull();
  });

  it("renders a plain table without stacking markup by default", () => {
    sample(false);
    const table = screen.getByRole("table", { name: "Synthetic jobs" });
    expect(table).not.toHaveAttribute("role");
    expect(within(table).getAllByText("Status")).toHaveLength(1);
  });
  it("makes the wrapper a focusable named region only when the table overflows", () => {
    const widths = vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(900);
    const client = vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(400);
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        disconnect() {}
      },
    );
    const { unmount } = sample(false);
    const region = screen.getByRole("region", { name: "Synthetic jobs" });
    expect(region).toHaveAttribute("tabindex", "0");
    unmount();
    widths.mockReturnValue(400);
    sample(false);
    expect(screen.queryByRole("region")).toBeNull();
    expect(screen.getByRole("table").parentElement).not.toHaveAttribute("tabindex");
    widths.mockRestore();
    client.mockRestore();
    vi.unstubAllGlobals();
  });
});

describe("status badges", () => {
  it("uses one wording per job and organization state", () => {
    render(
      <>
        <JobStatusBadge status="expired" />
        <CandidateVisibilityBadge visible={false} held />
        <CandidateVisibilityBadge visible held={false} />
        <VerificationBadge status="unverified" />
        <AccountStatusBadge status="suspended" />
      </>,
    );
    for (const text of [
      "Expired",
      "On hold by moderation",
      "Visible to candidates",
      "Not verified",
      "Suspended",
    ])
      expect(screen.getByText(text)).toBeInTheDocument();
  });

  it("falls back to a neutral label for an unknown value", () => {
    render(
      <>
        <JobStatusBadge status={"archived" as JobEffectiveStatus} />
        <VerificationBadge status="pending" />
      </>,
    );
    expect(screen.getAllByText("Status unavailable")).toHaveLength(2);
  });
});

describe("LoadError", () => {
  it("announces the failure and retries", () => {
    const retry = vi.fn();
    render(
      <LoadError
        headingLevel={1}
        title="Jobs could not be loaded"
        message="Down."
        onRetry={retry}
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Down.");
    expect(
      screen.getByRole("heading", { level: 1, name: "Jobs could not be loaded" }),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledOnce();
  });
});

describe("StatTiles", () => {
  it("pairs each label with its count", () => {
    render(
      <StatTiles
        label="Job summary"
        items={[
          { label: "Drafts", value: 2, icon: "pencil" },
          { label: "Closed", value: 0, icon: "inbox" },
        ]}
      />,
    );
    const list = screen.getByLabelText("Job summary");
    expect(
      within(list)
        .getAllByRole("term")
        .map((t) => t.textContent),
    ).toEqual(["Drafts", "Closed"]);
    expect(
      within(list)
        .getAllByRole("definition")
        .map((d) => d.textContent),
    ).toEqual(["2", "0"]);
  });
});

describe("StatTiles scope", () => {
  const items = [{ label: "Drafts", value: 3, icon: "pencil" }] as const;
  const noun = { one: "job", many: "jobs" };

  it("adds the 200-row note only when the list is full", () => {
    const { rerender } = render(
      <StatTiles label="Job summary" items={items} scope={{ shown: 199, noun }} />,
    );
    expect(screen.getByLabelText("Job summary")).toHaveAccessibleDescription(
      "Counts of the 199 jobs shown.",
    );
    rerender(<StatTiles label="Job summary" items={items} scope={{ shown: 200, noun }} />);
    expect(screen.getByLabelText("Job summary")).toHaveAccessibleDescription(
      "Counts of the 200 jobs shown. Only the latest 200 jobs are listed. More may exist and are not counted here.",
    );
    expect(screen.getByText(/Only the latest 200 jobs are listed/)).toBeVisible();
  });
});

describe("ConfirmDialog", () => {
  it("shows what the action applies to and focuses Cancel first", () => {
    const confirm = vi.fn();
    render(
      <ConfirmDialog
        open
        onOpenChange={() => undefined}
        tone="destructive"
        title="Revoke verification for Acme?"
        description="Its published jobs stop being visible."
        confirmLabel="Revoke verification"
        onConfirm={confirm}
      >
        <p>Acme · acme-synthetic</p>
      </ConfirmDialog>,
    );
    const dialog = screen.getByRole("alertdialog", { name: "Revoke verification for Acme?" });
    expect(within(dialog).getByText("Acme · acme-synthetic")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveFocus();
    fireEvent.click(within(dialog).getByRole("button", { name: "Revoke verification" }));
    expect(confirm).toHaveBeenCalledOnce();
  });
});
