import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { monthName, recentMonths } from "./ai-controls";

const state = vi.hoisted(() => ({
  requests: [] as { method: string; path: string; body: unknown }[],
  denied: false,
  configurationEnabled: true,
  switchOn: true,
  candidateAdmin: null as number | null,
  nextSet: false,
  failPut: null as null | { code: string; message: string; fields?: unknown },
}));

const zero = {
  requests: 0,
  succeeded: 0,
  refused: { gateway_disabled: 0, budget_exhausted: 0, other: 0 },
  failed: { timeout: 0, provider_error: 0, invalid_output: 0 },
  in_progress: 0,
  tokens: { input: 0, output: 0, charged: 0, reserved: 0 },
};

function budget(month: string, set: boolean) {
  return {
    month,
    set,
    limit_tokens: set ? 1_000_000 : null,
    used_tokens: set ? 1234 : 0,
    reserved_tokens: 0,
    remaining_tokens: set ? 998_766 : 0,
    over_limit: false,
  };
}

function overview(month = "2026-12") {
  const configured = state.configurationEnabled;
  const effective = configured && state.switchOn;
  return {
    gateway: {
      effective_enabled: effective,
      blocked_by: !configured ? "configuration" : !state.switchOn ? "emergency_switch" : null,
      configuration: {
        enabled: configured,
        gateway_enabled_setting: configured,
        provider: "test",
        simulated: true,
      },
      emergency_switch: {
        enabled: state.switchOn,
        reason: state.switchOn ? "" : "Synthetic incident",
        updated_at: "2026-12-05T10:00:00Z",
        updated_by: { id: "a1", full_name: "Ada Admin" },
      },
    },
    limits: {
      reset: { period: "calendar_month_utc", next_reset_at: "2027-01-01T00:00:00+00:00" },
      platform_monthly: {
        applies_to: "global",
        shared_across_features: true,
        months: [
          { ...budget("2026-12", true), current: true },
          { ...budget("2027-01", state.nextSet), current: false },
        ],
      },
      candidate_monthly: {
        applies_to: "each_candidate",
        shared_across_features: true,
        effective_tokens: state.candidateAdmin ?? 200_000,
        admin_tokens: state.candidateAdmin,
        environment_tokens: 200_000,
        source: state.candidateAdmin === null ? "environment" : "admin",
        applies_from: "budgets_created_after_change",
      },
      per_feature: [],
    },
    usage: {
      month,
      features: [
        {
          ...zero,
          task: "career.agent_answer",
          label: "Career Agent answers",
          registered: true,
          enabled_in_code: true,
          max_output_tokens: 600,
          budget: "shared",
          requests: 3,
          succeeded: 1,
          refused: { gateway_disabled: 1, budget_exhausted: 0, other: 0 },
          failed: { timeout: 1, provider_error: 0, invalid_output: 0 },
          tokens: { input: 1200, output: 34, charged: 1234, reserved: 0 },
        },
        {
          ...zero,
          task: "cv.extract",
          label: "CV extraction",
          registered: true,
          enabled_in_code: true,
          max_output_tokens: 4000,
          budget: "shared",
        },
      ],
      totals: { ...zero, requests: 3, succeeded: 1 },
      budgets: {
        platform: { ...budget(month, true), shared_across_features: true },
        candidates: {
          shared_across_features: true,
          count: 1,
          used_tokens: 1234,
          reserved_tokens: 0,
          exhausted: 0,
        },
      },
    },
    recent_changes: [
      {
        event: "gateway_disabled",
        at: "2026-12-05T10:00:00Z",
        actor: { id: "a1", full_name: "Ada Admin" },
        source: "admin",
        period: null,
        reason: "Synthetic incident",
        changes: { enabled: [true, false], reason: ["", "Synthetic incident"] },
      },
      {
        event: "budget_set",
        at: "2026-12-04T10:00:00Z",
        actor: null,
        source: "ai_budget",
        period: "2026-12",
        reason: null,
        changes: { limit_tokens: [null, 1_000_000] },
      },
    ],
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
        const month = new URLSearchParams(path.split("?")[1] ?? "").get("month") ?? "2026-12";
        return Promise.resolve(overview(month));
      },
      put: (path: string, body: Record<string, unknown>) => {
        state.requests.push({ method: "PUT", path, body });
        if (state.failPut) return fail(400, state.failPut);
        if (path === "/admin/ai/gateway") state.switchOn = Boolean(body.enabled);
        if (path === "/admin/ai/limits/candidate")
          state.candidateAdmin = body.limit_tokens as number | null;
        if (path === "/admin/ai/limits/platform" && body.month === "2027-01") state.nextSet = true;
        return Promise.resolve(overview());
      },
    },
  };
});

const { AiControls } = await import("./ai-controls");

beforeEach(() => {
  state.requests = [];
  state.denied = false;
  state.configurationEnabled = true;
  state.switchOn = true;
  state.candidateAdmin = null;
  state.nextSet = false;
  state.failPut = null;
  // jsdom has no showModal(); emulate what the browser does.
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  });
});

describe("AI controls", () => {
  it("shows a notice and no data without the AI-management permission", async () => {
    state.denied = true;
    render(<AiControls />);
    expect(await screen.findByText("AI management permission required")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /emergency switch/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("shows the effective state, shared budgets and usage by feature", async () => {
    render(<AiControls />);
    expect(await screen.findByText("Enabled")).toBeInTheDocument();
    expect(screen.getByText("Global, shared by all AI features")).toBeInTheDocument();
    expect(screen.getByText("Per candidate, shared by all AI features")).toBeInTheDocument();
    expect(screen.getByText("No platform budget for January 2027")).toBeInTheDocument();
    const usage = screen.getByRole("table", { name: "Usage by AI feature" });
    const agentRow = within(usage).getByRole("row", { name: /Career Agent answers/ });
    expect(agentRow).toHaveTextContent("1 (1 gateway off)");
    expect(agentRow).toHaveTextContent("1 (1 timeout)");
    expect(agentRow).toHaveTextContent("1,234");
    expect(agentRow).toHaveTextContent("Shared");
    expect(within(usage).getByRole("row", { name: /CV extraction/ })).toBeInTheDocument();
    const changes = screen.getByRole("list", { name: "Recent changes" });
    expect(changes).toHaveTextContent("Emergency switch turned off by Ada Admin");
    expect(changes).toHaveTextContent("Switch: on → off");
    expect(changes).toHaveTextContent("Platform budget set for December 2026 by an operator");
    expect(changes).toHaveTextContent("Limit: not set → 1,000,000 tokens");
  });

  it("requires a reason and confirmation to turn the switch off", async () => {
    render(<AiControls />);
    fireEvent.click(await screen.findByRole("button", { name: "Turn emergency switch off" }));
    expect(screen.getByText("Give a reason for the change.")).toBeInTheDocument();
    expect(state.requests.filter((r) => r.method === "PUT")).toHaveLength(0);
    fireEvent.change(screen.getByLabelText(/Reason for the change/), {
      target: { value: "Synthetic incident" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Turn emergency switch off" }));
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Turn emergency switch off" }));
    expect(await screen.findByText("Emergency switch turned off.")).toBeInTheDocument();
    expect(state.requests).toContainEqual({
      method: "PUT",
      path: "/admin/ai/gateway",
      body: { enabled: false, reason: "Synthetic incident" },
    });
    expect(await screen.findByText("Disabled by the emergency switch")).toBeInTheDocument();
  });

  it("says the configuration still disables the gateway when the switch is on", async () => {
    state.configurationEnabled = false;
    state.switchOn = false;
    render(<AiControls />);
    expect(await screen.findByText("Disabled by the environment configuration")).toBeVisible();
    fireEvent.change(screen.getByLabelText(/Reason for the change/), {
      target: { value: "Synthetic try" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Turn emergency switch on" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("still disables the gateway");
    fireEvent.click(within(dialog).getByRole("button", { name: "Turn emergency switch on" }));
    await screen.findByText("Emergency switch turned on.");
    expect(screen.getByText("Disabled", { exact: true })).toBeInTheDocument();
  });

  it("saves the platform budget for next month and the candidate budget", async () => {
    render(<AiControls />);
    const next = await screen.findByLabelText("Platform budget for January 2027 (tokens)");
    fireEvent.change(next, { target: { value: "12x" } });
    fireEvent.click(screen.getByRole("button", { name: "Save budget for January 2027" }));
    expect(screen.getByText("Enter a whole number of tokens (0 or more).")).toBeInTheDocument();
    fireEvent.change(next, { target: { value: "750000" } });
    fireEvent.click(screen.getByRole("button", { name: "Save budget for January 2027" }));
    expect(await screen.findByText("Platform budget for January 2027 saved.")).toBeVisible();
    expect(state.requests).toContainEqual({
      method: "PUT",
      path: "/admin/ai/limits/platform",
      body: { month: "2027-01", limit_tokens: 750000 },
    });

    fireEvent.change(screen.getByLabelText("Candidate monthly budget (tokens)"), {
      target: { value: "1234" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save candidate budget" }));
    expect(await screen.findByText("Candidate budget saved.")).toBeVisible();
    fireEvent.click(
      await screen.findByRole("button", { name: "Use the environment value (200,000)" }),
    );
    expect(
      await screen.findByText("Candidate budget now uses the environment value."),
    ).toBeVisible();
    expect(
      state.requests.filter((r) => r.path === "/admin/ai/limits/candidate").map((r) => r.body),
    ).toEqual([{ limit_tokens: 1234 }, { limit_tokens: null }]);
  });

  it("shows a server validation message", async () => {
    state.failPut = {
      code: "invalid_request",
      message: "The request is invalid.",
      fields: { month: ["Set the budget for this month or next month."] },
    };
    render(<AiControls />);
    fireEvent.click(await screen.findByRole("button", { name: "Save budget for December 2026" }));
    expect(
      await screen.findByText("Set the budget for this month or next month."),
    ).toBeInTheDocument();
  });

  it("loads another month's usage", async () => {
    render(<AiControls />);
    fireEvent.change(await screen.findByLabelText("Month (UTC)"), {
      target: { value: "2026-11" },
    });
    await waitFor(() => {
      expect(state.requests.at(-1)?.path).toBe("/admin/ai?month=2026-11");
    });
  });
});

describe("month helpers", () => {
  it("names UTC months and lists recent months across a year boundary", () => {
    expect(monthName("2027-01")).toBe("January 2027");
    expect(recentMonths("2027-02", 3)).toEqual(["2027-02", "2027-01", "2026-12"]);
  });
});
