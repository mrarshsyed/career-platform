import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  requests: [] as { method: string; path: string; body: unknown }[],
  denied: false,
  failCreate: null as null | { code: string; message: string; fields?: unknown },
  skillsFail: 0,
  skillsTruncated: false,
}));

const person = { id: "a1", full_name: "Curator Admin" };

function entry(overrides: Record<string, unknown> = {}) {
  return {
    id: "e1",
    kind: "occupation",
    name: "Synthetic Surveyor",
    aliases: ["Land Synth"],
    description: "",
    status: "draft",
    revision: 1,
    created_at: "2026-12-01T00:00:00Z",
    created_by: person,
    updated_at: "2026-12-01T00:00:00Z",
    updated_by: person,
    approved_at: null,
    approved_by: null,
    retired_at: null,
    retired_by: null,
    ...overrides,
  };
}

const draftLink = {
  ...entry({ id: "l1" }),
  occupation: { id: "e1", name: "Synthetic Surveyor", status: "approved" },
  skill: { id: "s1", name: "Synthetic Mapping", status: "approved" },
  basis: "",
};

vi.mock("@/lib/api/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/client")>();
  const fail = (status: number, body: { code: string; message: string; fields?: unknown }) =>
    Promise.reject(new actual.ApiError(status, body as never));
  const record = (method: string, path: string, body?: unknown) => {
    state.requests.push({ method, path, body });
    if (state.denied)
      return fail(403, { code: "permission_denied", message: "You do not have permission." });
    return null;
  };
  return {
    ...actual,
    api: {
      get: (path: string) => {
        const refused = record("GET", path);
        if (refused) return refused;
        if (path.startsWith("/admin/catalogue/skills?") || path === "/admin/catalogue/skills") {
          if (state.skillsFail > 0) {
            state.skillsFail -= 1;
            return fail(500, { code: "server_error", message: "The server failed." });
          }
          const q = new URLSearchParams(path.split("?")[1] ?? "").get("q");
          const items = [
            entry({ id: "s1", kind: "skill", name: "Synthetic Mapping", aliases: [] }),
            entry({
              id: "s9",
              kind: "skill",
              name: "Synthetic Palaeography",
              aliases: ["Old Script"],
            }),
          ].filter((s) => !q || s.name.toLowerCase().includes(q.toLowerCase()));
          return Promise.resolve({ items, truncated: state.skillsTruncated });
        }
        if (path.startsWith("/admin/catalogue/occupations/"))
          return Promise.resolve({
            ...entry({ status: "approved", revision: 2 }),
            links: [draftLink],
            history: [
              { event: "approved", at: "2026-12-02T00:00:00Z", actor: person, changes: {} },
              { event: "created", at: "2026-12-01T00:00:00Z", actor: person, changes: {} },
            ],
          });
        return Promise.resolve({ items: [entry()], truncated: false });
      },
      post: (path: string, body: unknown) => {
        const refused = record("POST", path, body);
        if (refused) return refused;
        if (path === "/admin/catalogue/occupations" && state.failCreate)
          return fail(409, state.failCreate);
        if (path.endsWith("/approve") && path.includes("/links/"))
          return fail(400, { code: "basis_required", message: "Record the basis first." });
        return Promise.resolve({ ...entry({ id: "e1" }), links: [], history: [] });
      },
      patch: (path: string, body: unknown) => {
        const refused = record("PATCH", path, body);
        if (refused) return refused;
        return Promise.resolve({ ...draftLink, basis: "Synthetic basis" });
      },
    },
  };
});

const { MasterData, parseAliases } = await import("./catalogue");

beforeEach(() => {
  state.requests = [];
  state.denied = false;
  state.failCreate = null;
  state.skillsFail = 0;
  state.skillsTruncated = false;
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  });
});

describe("MasterData", () => {
  it("shows a notice and no data without the catalogue permission", async () => {
    state.denied = true;
    render(<MasterData />);
    expect(await screen.findByText("Catalogue management permission required")).toBeVisible();
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByRole("button", { name: /Create draft/ })).toBeNull();
  });

  it("lists entries and creates a draft with aliases, one per line", async () => {
    render(<MasterData />);
    const table = await screen.findByRole("table", { name: "Occupations" });
    expect(within(table).getByText("Synthetic Surveyor")).toBeVisible();
    expect(within(table).getByText("Land Synth")).toBeVisible();
    fireEvent.change(screen.getAllByLabelText(/^Name/)[0] as HTMLElement, {
      target: { value: "Synthetic Baker" },
    });
    fireEvent.change(screen.getAllByLabelText("Aliases")[0] as HTMLElement, {
      target: { value: "Bread Synth\n\n  Oven Synth  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create draft occupation" }));
    await screen.findByText(/created as a draft/);
    expect(state.requests).toContainEqual({
      method: "POST",
      path: "/admin/catalogue/occupations",
      body: { name: "Synthetic Baker", aliases: ["Bread Synth", "Oven Synth"], description: "" },
    });
  });

  it("explains duplicate names with the conflicting entry", async () => {
    state.failCreate = {
      code: "duplicate_name",
      message: "A name or alias is already used by another occupation that is not retired.",
      fields: {
        conflicts: [{ term: "Land Synth", id: "e1", name: "Synthetic Surveyor", status: "draft" }],
      },
    };
    render(<MasterData />);
    await screen.findByRole("table", { name: "Occupations" });
    fireEvent.change(screen.getAllByLabelText(/^Name/)[0] as HTMLElement, {
      target: { value: "Land Synth" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create draft occupation" }));
    expect(
      await screen.findByText(/“Land Synth” is used by Synthetic Surveyor \(draft\)/),
    ).toBeVisible();
  });

  it("opens an entry with its links and history, and reports a missing basis", async () => {
    render(<MasterData />);
    fireEvent.click(await screen.findByRole("button", { name: "Open Synthetic Surveyor" }));
    const links = await screen.findByRole("table", { name: "Linked skills" });
    expect(within(links).getByText("No basis recorded")).toBeVisible();
    expect(screen.getByRole("list", { name: "History" })).toHaveTextContent(
      /Approved by Curator Admin/,
    );
    expect(screen.getByText("e1")).toBeVisible(); // stable ID shown
    fireEvent.click(
      within(links).getByRole("button", { name: "Approve link to Synthetic Mapping" }),
    );
    expect(await screen.findByText("Record the basis first.")).toBeVisible();

    fireEvent.click(
      within(links).getByRole("button", { name: "Edit basis for Synthetic Mapping" }),
    );
    fireEvent.change(within(links).getByLabelText("Basis for Synthetic Mapping"), {
      target: { value: "Synthetic basis" },
    });
    fireEvent.click(within(links).getByRole("button", { name: "Save basis" }));
    await waitFor(() => {
      expect(state.requests).toContainEqual({
        method: "PATCH",
        path: "/admin/catalogue/links/l1",
        body: { revision: 1, basis: "Synthetic basis" },
      });
    });
  });

  it("asks for confirmation before retiring", async () => {
    render(<MasterData />);
    fireEvent.click(await screen.findByRole("button", { name: "Open Synthetic Surveyor" }));
    fireEvent.click(await screen.findByRole("button", { name: "Retire occupation" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(dialog).toHaveTextContent("Retire Synthetic Surveyor?");
    expect(state.requests.some((r) => r.path.endsWith("/retire"))).toBe(false);
    fireEvent.click(within(dialog).getByRole("button", { name: "Retire occupation" }));
    await waitFor(() => {
      expect(state.requests).toContainEqual({
        method: "POST",
        path: "/admin/catalogue/occupations/e1/retire",
        body: { revision: 2 },
      });
    });
  });
});

describe("link picker", () => {
  async function openOccupation() {
    render(<MasterData />);
    fireEvent.click(await screen.findByRole("button", { name: "Open Synthetic Surveyor" }));
    return screen.findByRole("search", { name: "Find a skill to link" });
  }

  const skillRequests = () =>
    state.requests.filter((r) => r.path.startsWith("/admin/catalogue/skills")).map((r) => r.path);

  it("asks the server for draft and approved skills, limited and in name order", async () => {
    await openOccupation();
    await screen.findByLabelText(/^Skill/);
    expect(skillRequests()).toEqual([
      "/admin/catalogue/skills?status=draft%2Capproved&order=name&limit=50",
    ]);
    // The already-linked skill is shown but cannot be chosen.
    expect(
      screen.getByRole("option", { name: /Synthetic Mapping.*already linked/ }),
    ).toBeDisabled();
  });

  it("searches by name or alias on the server and links the found skill", async () => {
    const search = await openOccupation();
    fireEvent.change(within(search).getByLabelText("Search skills by name or alias"), {
      target: { value: " palaeo " },
    });
    fireEvent.click(within(search).getByRole("button", { name: "Search skills" }));
    await waitFor(() => {
      expect(skillRequests().at(-1)).toBe(
        "/admin/catalogue/skills?status=draft%2Capproved&order=name&limit=50&q=palaeo",
      );
    });
    expect(await screen.findByText("1 matching skill for “palaeo”.")).toBeVisible();
    fireEvent.change(screen.getByLabelText(/^Skill/), { target: { value: "s9" } });
    fireEvent.click(screen.getByRole("button", { name: "Add link" }));
    await waitFor(() => {
      expect(state.requests).toContainEqual({
        method: "POST",
        path: "/admin/catalogue/links",
        body: { occupation_id: "e1", skill_id: "s9", basis: "" },
      });
    });
  });

  it("says when results are truncated", async () => {
    state.skillsTruncated = true;
    await openOccupation();
    expect(
      await screen.findByText(/Showing the first 50 matching skills in name order/),
    ).toBeVisible();
  });

  it("shows a load error with a retry instead of an empty list", async () => {
    state.skillsFail = 1;
    await openOccupation();
    expect(await screen.findByText("Skills could not be loaded")).toBeVisible();
    expect(screen.queryByLabelText(/^Skill/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByLabelText(/^Skill/)).toBeVisible();
  });

  it("says when nothing matches", async () => {
    const search = await openOccupation();
    fireEvent.change(within(search).getByLabelText("Search skills by name or alias"), {
      target: { value: "nothing" },
    });
    fireEvent.click(within(search).getByRole("button", { name: "Search skills" }));
    expect(await screen.findByText("No draft or approved skill matches “nothing”.")).toBeVisible();
  });
});

describe("parseAliases", () => {
  it("keeps non-blank trimmed lines", () => {
    expect(parseAliases(" a \n\n b\n")).toEqual(["a", "b"]);
  });
});
