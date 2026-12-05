import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { adminNavigation, employerNavigation } from "@/config/navigation";
import { AreaPlaceholderPage } from "./area-placeholder-page";
import { CandidateShell } from "./candidate-shell";
import { PublicFooter } from "./public-footer";
import { PublicHeader } from "./public-header";
import { WorkspaceShell } from "./workspace-shell";

const viewer = { fullName: "Ada Lovelace", email: "ada@example.test" };

const pathname = vi.hoisted(() => ({ current: "/career" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }));

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute("open", "");
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute("open");
    this.dispatchEvent(new Event("close"));
  });
});

describe("CandidateShell", () => {
  it("renders desktop and mobile navigation, entry points, a skip link and the signed-in account", () => {
    pathname.current = "/career/grow";
    const { container } = render(
      <CandidateShell viewer={viewer}>
        <p>content</p>
      </CandidateShell>,
    );
    expect(container.querySelector("[data-experience='candidate']")).not.toBeNull();
    expect(screen.getByRole("link", { name: "Skip to main content" })).toHaveAttribute(
      "href",
      "#main-content",
    );
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
    const desktop = screen.getByRole("navigation", { name: "Candidate" });
    const mobile = screen.getByRole("navigation", { name: "Candidate mobile" });
    for (const nav of [desktop, mobile]) {
      expect(
        within(nav)
          .getAllByRole("link")
          .map((link) => link.textContent),
      ).toEqual(["Career Home", "Opportunities", "Applications", "Grow", "Career Agent"]);
      expect(within(nav).getByRole("link", { name: "Grow" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      expect(within(nav).getByRole("link", { name: "Career Home" })).not.toHaveAttribute(
        "aria-current",
      );
    }
    expect(screen.getByRole("link", { name: "Search" })).toHaveAttribute("href", "/career/search");
    expect(screen.getByRole("link", { name: "Career Inbox" })).toHaveAttribute(
      "href",
      "/career/inbox",
    );
    expect(screen.getByRole("link", { name: "Notifications" })).toHaveAttribute(
      "href",
      "/career/notifications",
    );
    fireEvent.click(screen.getByRole("button", { name: "Account menu" }));
    expect(screen.getByRole("menuitem", { name: "Career Profile" })).toHaveAttribute(
      "href",
      "/career/profile",
    );
    expect(screen.getByText("Ada Lovelace")).toBeInTheDocument();
    expect(screen.getByText("ada@example.test")).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Sign out" })).not.toHaveAttribute(
      "aria-disabled",
      "true",
    );
    // Real shells carry no preview banner.
    expect(screen.queryByRole("note")).not.toBeInTheDocument();
  });
});

describe("WorkspaceShell", () => {
  it.each([
    { area: "employer", navigation: employerNavigation },
    { area: "admin", navigation: adminNavigation },
  ])("renders the $area workspace with grouped sidebar navigation", ({ navigation }) => {
    pathname.current = `${navigation.basePath}/settings`;
    const { container } = render(
      <WorkspaceShell navigation={navigation} viewer={viewer}>
        <p>content</p>
      </WorkspaceShell>,
    );
    expect(container.querySelector(`[data-experience='${navigation.area}']`)).not.toBeNull();
    const sidebar = screen.getByRole("navigation", { name: `${navigation.label} navigation` });
    const links = within(sidebar).getAllByRole("link");
    expect(links).toHaveLength(
      navigation.sections.reduce((count, section) => count + section.items.length, 0),
    );
    const active = links.filter((link) => link.getAttribute("aria-current") === "page");
    expect(active).toHaveLength(1);
    expect(active[0]).toHaveAttribute("href", `${navigation.basePath}/settings`);
    const unavailable = navigation.sections
      .flatMap((section) => section.items)
      .filter((item) => item.status === "unavailable");
    expect(within(sidebar).getAllByText(", not available yet")).toHaveLength(unavailable.length);
  });

  it("opens the mobile navigation drawer as a modal dialog", () => {
    pathname.current = "/admin";
    render(
      <WorkspaceShell navigation={adminNavigation} viewer={viewer}>
        <p>content</p>
      </WorkspaceShell>,
    );
    const menu = screen.getByRole("button", { name: "Open navigation" });
    expect(menu).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(menu);
    const drawer = screen.getByRole("dialog", { name: "Super Admin" });
    expect(
      within(drawer).getByRole("navigation", { name: "Super Admin navigation" }),
    ).toBeInTheDocument();
    fireEvent.click(within(drawer).getByRole("link", { name: /Organizations/ }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("AreaPlaceholderPage", () => {
  it("shows the destination and an explicit unavailable state, never data", () => {
    render(<AreaPlaceholderPage navigation={employerNavigation} segment="jobs" />);
    expect(screen.getByRole("heading", { level: 1, name: "Jobs" })).toBeInTheDocument();
    expect(screen.getByText("Not available yet")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Jobs is not available yet" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toHaveTextContent(
      "EmployerJobs",
    );
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("rejects unknown segments", () => {
    expect(() =>
      render(<AreaPlaceholderPage navigation={employerNavigation} segment="nope" />),
    ).toThrow();
  });
});

describe("Public layout", () => {
  it("offers no sign-in or registration and links only to existing anchors", () => {
    render(
      <>
        <PublicHeader />
        <PublicFooter />
      </>,
    );
    expect(screen.queryByText(/sign in/i)).not.toBeInTheDocument();
    const hrefs = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
    for (const href of hrefs) expect(href).toMatch(/^\/(#[a-z-]+)?$/);
    expect(screen.getByRole("contentinfo")).toHaveTextContent("temporary working name");
  });

  it("toggles the mobile menu with aria-expanded and closes it with Escape", () => {
    render(<PublicHeader />);
    const toggle = screen.getByRole("button", { name: "Open menu" });
    fireEvent.click(toggle);
    expect(screen.getByRole("button", { name: "Close menu" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("returns focus to the toggle when Escape closes the menu from inside the panel", () => {
    render(<PublicHeader />);
    const toggle = screen.getByRole("button", { name: "Open menu" });
    fireEvent.click(toggle);
    const panel = document.getElementById(toggle.getAttribute("aria-controls") ?? "");
    expect(panel).not.toBeNull();
    expect(panel).not.toHaveAttribute("hidden");
    const firstLink = within(panel as HTMLElement).getAllByRole("link")[0];
    firstLink?.focus();
    expect(firstLink).toHaveFocus();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.getByRole("button", { name: "Open menu" })).toHaveFocus();
  });
});
