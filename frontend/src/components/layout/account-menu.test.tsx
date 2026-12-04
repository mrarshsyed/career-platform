import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AccountMenu } from "./account-menu";

const mocks = vi.hoisted(() => ({ post: vi.fn(), navigate: vi.fn() }));
vi.mock("@/lib/hard-navigate", () => ({ hardNavigate: mocks.navigate }));
vi.mock("@/lib/api/client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/client")>();
  return { ...actual, api: { ...actual.api, post: mocks.post } };
});

const viewer = { fullName: "Ada Lovelace", email: "ada@example.test" };

function renderMenu() {
  render(<AccountMenu viewer={viewer} trigger="Account" triggerClassName="" />);
}

async function chooseSignOut() {
  fireEvent.click(screen.getByRole("button", { name: "Account menu" }));
  await act(async () => {
    fireEvent.click(screen.getByRole("menuitem", { name: "Sign out" }));
    await Promise.resolve();
  });
}

beforeEach(() => {
  mocks.post.mockReset();
  mocks.navigate.mockReset();
});

describe("AccountMenu sign-out", () => {
  it("navigates to sign-in only after the backend confirms the logout", async () => {
    let confirm: (value?: unknown) => void = () => undefined;
    mocks.post.mockReturnValue(
      new Promise((resolve) => {
        confirm = resolve;
      }),
    );
    renderMenu();
    await chooseSignOut();
    expect(mocks.post).toHaveBeenCalledWith("/auth/logout");
    expect(mocks.navigate).not.toHaveBeenCalled(); // still waiting for the backend
    await act(async () => {
      confirm();
      await Promise.resolve();
    });
    await waitFor(() => {
      expect(mocks.navigate).toHaveBeenCalledWith("/sign-in");
    });
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("stays signed in, shows an error and lets the user retry when logout fails", async () => {
    const { ApiError } = await import("@/lib/api/client");
    mocks.post.mockRejectedValueOnce(
      new ApiError(0, { code: "network_error", message: "unreachable" }),
    );
    renderMenu();
    await chooseSignOut();
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Sign-out failed");
    expect(alert).toHaveTextContent("You are still signed in");
    expect(mocks.navigate).not.toHaveBeenCalled();

    mocks.post.mockResolvedValueOnce(undefined);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Try again" }));
      await Promise.resolve();
    });
    await waitFor(() => {
      expect(mocks.navigate).toHaveBeenCalledWith("/sign-in");
    });
    expect(mocks.post).toHaveBeenCalledTimes(2);
  });

  it("re-enables Sign out in the menu after a failure", async () => {
    mocks.post.mockRejectedValueOnce(new Error("boom"));
    renderMenu();
    await chooseSignOut();
    await screen.findByRole("alert");
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Account menu" }));
    expect(screen.getByRole("menuitem", { name: "Sign out" })).not.toHaveAttribute(
      "aria-disabled",
      "true",
    );
  });
});
