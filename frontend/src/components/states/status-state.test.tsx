import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  EmptyState,
  ErrorState,
  NotFoundState,
  PermissionDeniedState,
  StatusState,
  UnavailableState,
} from "./status-state";

describe("Status states", () => {
  it("render an icon plus explicit text for every kind", () => {
    const { container } = render(
      <>
        <EmptyState title="Nothing yet" />
        <ErrorState title="Failed" />
        <PermissionDeniedState />
        <NotFoundState />
        <UnavailableState feature="Jobs" plannedPackage={5} />
      </>,
    );
    for (const kind of ["empty", "error", "permission-denied", "not-found", "unavailable"]) {
      const region = container.querySelector(`[data-state="${kind}"]`);
      expect(region).not.toBeNull();
      expect(region?.querySelector("svg[aria-hidden='true']")).not.toBeNull();
      expect(region?.querySelector("h2")?.textContent).toBeTruthy();
    }
  });

  it("states plainly that an unavailable feature is not built and names its package", () => {
    render(<UnavailableState feature="Opportunities" plannedPackage={5} />);
    expect(
      screen.getByRole("heading", { name: "Opportunities is not available yet" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Planned · Package 5")).toBeInTheDocument();
    expect(screen.getByText(/has not been built/)).toBeInTheDocument();
  });

  it("uses safe defaults for permission denied and not found", () => {
    render(
      <>
        <PermissionDeniedState />
        <NotFoundState headingLevel={1} />
      </>,
    );
    expect(
      screen.getByRole("heading", { level: 2, name: "You do not have access to this page" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Page not found" })).toBeInTheDocument();
  });

  it("supports a page-level heading and actions", () => {
    render(
      <StatusState
        kind="error"
        title="Broken"
        headingLevel={1}
        action={<button type="button">Retry</button>}
      />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Broken" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
  });
});
