import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

/** Employer self-signup forms (LP-6). Synthetic values only. */

const calls = vi.hoisted(() => ({
  posts: [] as { path: string; body: unknown }[],
  fail: null as null | { status: number; code: string; message: string },
}));

vi.mock("@/lib/api/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/client")>();
  return {
    ...actual,
    api: {
      post: (path: string, body: unknown) => {
        calls.posts.push({ path, body });
        if (calls.fail) {
          const { status, code, message } = calls.fail;
          return Promise.reject(new actual.ApiError(status, { code, message }));
        }
        return Promise.resolve(
          path === "/auth/employer/activate"
            ? { status: "activated", organization: { name: "Northwind (synthetic)" } }
            : { status: "activation_sent" },
        );
      },
    },
  };
});

const { EmployerRegisterForm } = await import("./employer-register-form");
const { EmployerActivateForm, AFTER_ACTIVATION } = await import("./employer-activate-form");

beforeEach(() => {
  calls.posts = [];
  calls.fail = null;
});

function fill(label: RegExp | string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

describe("EmployerRegisterForm", () => {
  it("sends the name, work email and organization, then says to check email", async () => {
    render(<EmployerRegisterForm />);
    fill(/Your full name/, "Nadia Owner");
    fill(/Work email/, "owner@northwind.example.test");
    fill(/Organization name/, "Northwind (synthetic)");
    fireEvent.click(screen.getByRole("button", { name: "Register organization" }));
    expect(await screen.findByText("Check your email")).toBeVisible();
    expect(calls.posts).toEqual([
      {
        path: "/auth/employer/register",
        body: {
          full_name: "Nadia Owner",
          email: "owner@northwind.example.test",
          organization_name: "Northwind (synthetic)",
        },
      },
    ]);
  });

  it("explains that a new organization is always created", () => {
    render(<EmployerRegisterForm />);
    expect(screen.getByLabelText(/Organization name/)).toHaveAccessibleDescription(
      "A new organization is created for you. To join an existing one, ask its owner to invite you.",
    );
  });

  it("shows a throttling error and keeps the form", async () => {
    calls.fail = { status: 429, code: "throttled", message: "Too many requests." };
    render(<EmployerRegisterForm />);
    fireEvent.click(screen.getByRole("button", { name: "Register organization" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Too many attempts");
    expect(screen.getByRole("button", { name: "Register organization" })).toBeVisible();
  });
});

describe("EmployerActivateForm", () => {
  const link = { uid: "dWlk", token: "abc-123", signup: "11111111-1111-1111-1111-111111111111" };

  it("sets the password, names the new organization and leads to sign-in and MFA", async () => {
    render(<EmployerActivateForm {...link} />);
    fill(/^Choose a password/, "a-long-synthetic-pass-1");
    fill(/^Confirm password/, "a-long-synthetic-pass-1");
    fireEvent.click(screen.getByRole("button", { name: "Activate account" }));
    expect(await screen.findByText(/Northwind \(synthetic\) is created/)).toBeVisible();
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", AFTER_ACTIVATION);
    expect(AFTER_ACTIVATION).toBe("/sign-in?next=%2Femployer%2Fverification");
    expect(calls.posts[0]).toEqual({
      path: "/auth/employer/activate",
      body: { ...link, password: "a-long-synthetic-pass-1" },
    });
  });

  it("refuses mismatched passwords without calling the API", async () => {
    render(<EmployerActivateForm {...link} />);
    fill(/^Choose a password/, "a-long-synthetic-pass-1");
    fill(/^Confirm password/, "something-else-entirely");
    fireEvent.click(screen.getByRole("button", { name: "Activate account" }));
    expect(await screen.findByText("The passwords do not match.")).toBeVisible();
    expect(calls.posts).toEqual([]);
  });

  it("explains an unusable link and offers to register again", async () => {
    calls.fail = { status: 400, code: "invalid_token", message: "Invalid." };
    render(<EmployerActivateForm {...link} />);
    fill(/^Choose a password/, "a-long-synthetic-pass-1");
    fill(/^Confirm password/, "a-long-synthetic-pass-1");
    fireEvent.click(screen.getByRole("button", { name: "Activate account" }));
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("This link cannot be used");
    });
    expect(screen.getByRole("link", { name: "Register again" })).toHaveAttribute(
      "href",
      "/employer/register",
    );
  });

  it("shows the same message when the link is incomplete", () => {
    render(<EmployerActivateForm uid="dWlk" token="abc-123" signup={null} />);
    expect(screen.getByRole("alert")).toHaveTextContent("This link cannot be used");
    expect(screen.queryByRole("button", { name: "Activate account" })).toBeNull();
  });
});
