import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { VerificationRequest, VerificationState } from "./verification";

/** Organization verification request (LP-6). Synthetic values only. */

const server = vi.hoisted(() => ({
  state: null as VerificationState | null,
  posts: [] as unknown[],
  failGet: 0,
}));

const DETAILS = {
  website: "https://northwind.example.test",
  trade_licence_number: "TL-12345/2026",
  contact_name: "Nadia Owner",
  contact_email: "compliance@northwind.example.test",
  contact_phone: "+971 4 000 0000",
};

function request(state: VerificationRequest["state"]): VerificationRequest {
  return {
    id: "r1",
    state,
    ...DETAILS,
    submitted_at: "2026-12-05T10:00:00Z",
    reviewed_at: state === "pending" ? null : "2026-12-06T10:00:00Z",
  };
}

function unverified(extra: Partial<VerificationState> = {}): VerificationState {
  return {
    verification_status: "unverified",
    verified_at: null,
    request: null,
    permissions: { submit: true },
    ...extra,
  };
}

vi.mock("@/lib/api/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/client")>();
  return {
    ...actual,
    api: {
      get: () => {
        if (server.failGet > 0) {
          server.failGet -= 1;
          return Promise.reject(
            new actual.ApiError(503, { code: "server_error", message: "Service unavailable." }),
          );
        }
        return Promise.resolve(server.state);
      },
      post: (_path: string, body: unknown) => {
        server.posts.push(body);
        return Promise.resolve(
          unverified({ request: request("pending"), permissions: { submit: false } }),
        );
      },
    },
  };
});

const { OrganizationVerificationRequest } = await import("./verification");

beforeEach(() => {
  server.state = unverified();
  server.posts = [];
  server.failGet = 0;
});

describe("OrganizationVerificationRequest", () => {
  it("sends the business details and then shows the request waiting for review", async () => {
    render(<OrganizationVerificationRequest />);
    const fields: [RegExp, string][] = [
      [/Company website/, DETAILS.website],
      [/Trade licence number/, DETAILS.trade_licence_number],
      [/Business contact name/, DETAILS.contact_name],
      [/Business contact email/, DETAILS.contact_email],
      [/Business contact phone/, DETAILS.contact_phone],
    ];
    for (const [label, value] of fields) {
      fireEvent.change(await screen.findByLabelText(label), { target: { value } });
    }
    fireEvent.click(screen.getByRole("button", { name: "Send verification request" }));
    expect(await screen.findByText("Request sent")).toBeVisible();
    expect(server.posts).toEqual([DETAILS]);
    expect(screen.getByRole("heading", { name: "Request waiting for review" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Send verification request" })).toBeNull();
  });

  it("offers no form while a request waits", async () => {
    server.state = unverified({ request: request("pending"), permissions: { submit: false } });
    render(<OrganizationVerificationRequest />);
    expect(await screen.findByText("TL-12345/2026")).toBeVisible();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("explains a declined request and pre-fills a new one", async () => {
    server.state = unverified({ request: request("declined") });
    render(<OrganizationVerificationRequest />);
    expect(await screen.findByText(/was not approved/)).toBeVisible();
    expect(screen.getByLabelText(/Trade licence number/)).toHaveValue("TL-12345/2026");
  });

  it("tells recruiters to ask an owner or admin", async () => {
    server.state = unverified({ permissions: { submit: false } });
    render(<OrganizationVerificationRequest />);
    expect(await screen.findByText("Ask an owner or admin")).toBeVisible();
    expect(screen.queryByRole("button", { name: "Send verification request" })).toBeNull();
  });

  it("shows a verified organization without a form", async () => {
    server.state = {
      ...unverified({ request: request("approved"), permissions: { submit: false } }),
      verification_status: "verified",
      verified_at: "2026-12-06T10:00:00Z",
    };
    render(<OrganizationVerificationRequest />);
    expect(await screen.findByText("Your organization is verified")).toBeVisible();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("offers a retry when the state cannot be loaded", async () => {
    server.failGet = 1;
    render(<OrganizationVerificationRequest />);
    expect(
      await screen.findByRole("heading", { name: "Verification could not be loaded" }),
    ).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("button", { name: "Send verification request" })).toBeVisible();
  });
});
