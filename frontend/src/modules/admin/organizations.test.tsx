import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const calls = vi.hoisted(() => ({
  requests: [] as { method: string; path: string; body: unknown }[],
  canVerify: true,
  failLoads: 0,
}));

const unverified = {
  id: "o1",
  name: "Acme",
  slug: "acme",
  status: "active",
  member_count: 2,
  verification_status: "unverified",
  verified_at: null,
  verified_by: null,
  created_at: "2026-12-01T00:00:00Z",
};

vi.mock("@/lib/api/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/client")>();
  return {
    ...actual,
    api: {
      get: (path: string) => {
        calls.requests.push({ method: "GET", path, body: undefined });
        if (calls.failLoads > 0) {
          calls.failLoads -= 1;
          return Promise.reject(
            new actual.ApiError(503, { code: "server_error", message: "Service unavailable." }),
          );
        }
        return Promise.resolve({
          organizations: [unverified],
          permissions: { verify_organizations: calls.canVerify },
        });
      },
      post: (path: string, body: unknown) => {
        calls.requests.push({ method: "POST", path, body });
        return Promise.resolve({
          ...unverified,
          verification_status: "verified",
          verified_at: "2026-12-05T10:00:00Z",
          verified_by: { id: "a1", full_name: "Platform Admin" },
        });
      },
    },
  };
});

const { OrganizationVerification } = await import("./organizations");

beforeEach(() => {
  calls.requests = [];
  calls.canVerify = true;
  calls.failLoads = 0;
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  });
});

describe("OrganizationVerification", () => {
  it("verifies an organization after confirmation and shows who verified it", async () => {
    render(<OrganizationVerification />);
    fireEvent.click(await screen.findByRole("button", { name: "Verify Acme" }));
    const dialog = screen.getByRole("alertdialog", { name: "Verify Acme?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Verify organization" }));
    expect(await screen.findByText("Acme is verified and can publish jobs.")).toBeInTheDocument();
    expect(calls.requests.at(-1)).toEqual({
      method: "POST",
      path: "/admin/organizations/o1/verification",
      body: { action: "verify" },
    });
    const row = screen.getByRole("row", { name: /Acme/ });
    expect(within(row).getByText("Platform Admin")).toBeInTheDocument();
    expect(within(row).getByText("5 Dec 2026")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Revoke verification for Acme" })).toBeVisible();
  });

  it("does nothing when the confirmation is cancelled", async () => {
    render(<OrganizationVerification />);
    fireEvent.click(await screen.findByRole("button", { name: "Verify Acme" }));
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(calls.requests.filter((r) => r.method === "POST")).toHaveLength(0);
  });

  it("shows no verification controls without the permission (Package 6A)", async () => {
    calls.canVerify = false;
    render(<OrganizationVerification />);
    expect(await screen.findByText("Acme")).toBeInTheDocument();
    expect(screen.getByText("View only")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Verify|Revoke/ })).toBeNull();
    expect(screen.queryByRole("columnheader", { name: "Action" })).toBeNull();
    expect(calls.requests.filter((r) => r.method === "POST")).toHaveLength(0);
  });

  it("offers a retry when the organizations cannot be loaded", async () => {
    calls.failLoads = 1;
    render(<OrganizationVerification />);
    expect(
      await screen.findByRole("heading", { name: "Organizations could not be loaded" }),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("table", { name: "Employer organizations" })).toBeVisible();
    const summary = screen.getByLabelText("Organization summary");
    expect(within(summary).getByText("Awaiting verification").nextSibling).toHaveTextContent("1");
    expect(within(summary).getByText("Organizations shown").nextSibling).toHaveTextContent("1");
    // Below the 200-row cap: no "more may exist" note.
    expect(summary).toHaveAccessibleDescription("Counts of the 1 organization shown.");
  });
});
