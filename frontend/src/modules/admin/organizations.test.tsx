import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const calls = vi.hoisted(() => ({
  requests: [] as { method: string; path: string; body: unknown }[],
  canVerify: true,
  failLoads: 0,
  withRequest: false,
  requestId: "r1",
  stalePost: false,
}));

const pendingRequest = {
  id: "r1",
  state: "pending",
  submitted_at: "2026-12-04T09:00:00Z",
  website: "https://acme.example.test",
  trade_licence_number: "TL-777",
  contact_name: "Casey Contact",
  contact_email: "casey@acme.example.test",
  contact_phone: "+971 4 000 0000",
};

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
  verification_request: null as null | Record<string, unknown>,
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
        const request = calls.withRequest
          ? calls.canVerify
            ? { ...pendingRequest, id: calls.requestId }
            : { id: calls.requestId, state: "pending", submitted_at: pendingRequest.submitted_at }
          : null;
        return Promise.resolve({
          organizations: [{ ...unverified, verification_request: request }],
          pending_requests: calls.withRequest ? 1 : 0,
          permissions: { verify_organizations: calls.canVerify },
        });
      },
      post: (path: string, body: unknown) => {
        calls.requests.push({ method: "POST", path, body });
        if (calls.stalePost) {
          return Promise.reject(
            new actual.ApiError(409, {
              code: "stale_request",
              message: "The verification request changed since you opened it. Review it again.",
            }),
          );
        }
        if ((body as { action: string }).action === "decline") {
          return Promise.resolve({
            ...unverified,
            verification_request: { ...pendingRequest, state: "declined" },
          });
        }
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
  calls.withRequest = false;
  calls.requestId = "r1";
  calls.stalePost = false;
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
      // A manual verification: the dialog showed no request.
      body: { action: "verify", request_id: null },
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

  it("lists a waiting request with its details and declines it after confirmation", async () => {
    calls.withRequest = true;
    render(<OrganizationVerification />);
    const queue = await screen.findByRole("list", { name: "Requests awaiting review" });
    expect(within(queue).getByText("TL-777")).toBeVisible();
    expect(within(queue).getByText("https://acme.example.test")).toBeVisible();
    // Shown as text, never as a link to the applicant's site.
    expect(within(queue).queryByRole("link")).toBeNull();
    expect(screen.getByText("Request waiting")).toBeVisible();
    fireEvent.click(within(queue).getByRole("button", { name: "Decline the request from Acme" }));
    const dialog = screen.getByRole("alertdialog", {
      name: "Decline the verification request from Acme?",
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Decline request" }));
    expect(
      await screen.findByText(
        "The request from Acme was declined. It stays unverified and may send a new request.",
      ),
    ).toBeVisible();
    expect(calls.requests.at(-1)).toEqual({
      method: "POST",
      path: "/admin/organizations/o1/verification",
      body: { action: "decline", request_id: "r1" },
    });
    expect(screen.getByText("No request is waiting for review.")).toBeVisible();
  });

  it("approves a waiting request by verifying the organization", async () => {
    calls.withRequest = true;
    render(<OrganizationVerification />);
    fireEvent.click(await screen.findByRole("button", { name: "Approve and verify Acme" }));
    const dialog = screen.getByRole("alertdialog", { name: "Verify Acme?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Verify organization" }));
    expect(await screen.findByText("Acme is verified and can publish jobs.")).toBeVisible();
    expect(calls.requests.at(-1)?.body).toEqual({ action: "verify", request_id: "r1" });
  });

  it("refuses a decision on a request that changed and shows the replacement", async () => {
    // The dialog shows request r1; before confirming, r1 is closed and r2 arrives.
    calls.withRequest = true;
    render(<OrganizationVerification />);
    fireEvent.click(await screen.findByRole("button", { name: "Approve and verify Acme" }));
    calls.stalePost = true;
    calls.requestId = "r2";
    const loads = calls.requests.filter((r) => r.method === "GET").length;
    const dialog = screen.getByRole("alertdialog", { name: "Verify Acme?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Verify organization" }));
    expect(
      await screen.findByText(
        "The verification request changed since you opened it. Review it again. The list was refreshed.",
      ),
    ).toBeVisible();
    expect(calls.requests.find((r) => r.method === "POST")?.body).toEqual({
      action: "verify",
      request_id: "r1",
    });
    expect(calls.requests.filter((r) => r.method === "GET").length).toBe(loads + 1);
    // The organization stays unverified, and the next decision names r2.
    expect(screen.getByRole("button", { name: "Verify Acme" })).toBeVisible();
    calls.stalePost = false;
    fireEvent.click(screen.getByRole("button", { name: "Decline the request from Acme" }));
    const decline = screen.getByRole("alertdialog", {
      name: "Decline the verification request from Acme?",
    });
    fireEvent.click(within(decline).getByRole("button", { name: "Decline request" }));
    await screen.findByText(/was declined/);
    expect(calls.requests.at(-1)?.body).toEqual({ action: "decline", request_id: "r2" });
  });

  it("shows only a count of waiting requests to administrators without the permission", async () => {
    calls.withRequest = true;
    calls.canVerify = false;
    render(<OrganizationVerification />);
    expect(await screen.findByText(/1 request is waiting/)).toBeVisible();
    expect(screen.queryByText("TL-777")).toBeNull();
    expect(screen.queryByRole("list", { name: "Requests awaiting review" })).toBeNull();
  });
});
