import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ConfirmDialog, Dialog } from "./dialog";
import { DropdownMenu } from "./dropdown-menu";
import { Tabs } from "./tabs";
import { DEFAULT_TOAST_DURATION, ToastProvider, useToast } from "./toast";
import { Tooltip } from "./tooltip";

describe("Tabs", () => {
  const items = [
    { id: "a", label: "First", content: "Panel A" },
    { id: "b", label: "Second", content: "Panel B" },
    { id: "c", label: "Third", content: "Panel C", disabled: true },
  ];

  it("links tabs to panels and uses a roving tabindex", () => {
    render(<Tabs label="Sections" items={items} />);
    const first = screen.getByRole("tab", { name: "First" });
    expect(screen.getByRole("tablist", { name: "Sections" })).toBeInTheDocument();
    expect(first).toHaveAttribute("aria-selected", "true");
    expect(first).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("tab", { name: "Second" })).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Panel A");
  });

  it.each(["missing", "c"])("falls back from unavailable default tab %s", (defaultValue) => {
    render(<Tabs label="Sections" items={items} defaultValue={defaultValue} />);
    expect(screen.getByRole("tab", { name: "First" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Panel A");
  });

  it("keeps a tab reachable after the selection is disabled or removed", () => {
    const { rerender } = render(<Tabs label="Sections" items={items} defaultValue="b" />);
    rerender(
      <Tabs
        label="Sections"
        items={items.map((item) => (item.id === "b" ? { ...item, disabled: true } : item))}
        defaultValue="b"
      />,
    );
    expect(screen.getByRole("tab", { name: "First" })).toHaveAttribute("tabindex", "0");
    rerender(
      <Tabs label="Sections" items={items.filter((item) => item.id !== "b")} defaultValue="b" />,
    );
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Panel A");
  });

  it("moves with arrow keys, Home and End, skipping disabled tabs", () => {
    render(<Tabs label="Sections" items={items} />);
    const first = screen.getByRole("tab", { name: "First" });
    fireEvent.keyDown(first, { key: "ArrowRight" });
    const second = screen.getByRole("tab", { name: "Second" });
    expect(second).toHaveAttribute("aria-selected", "true");
    expect(second).toHaveFocus();
    fireEvent.keyDown(second, { key: "ArrowRight" });
    expect(first).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(first, { key: "End" });
    expect(second).toHaveAttribute("aria-selected", "true");
    fireEvent.keyDown(second, { key: "Home" });
    expect(first).toHaveFocus();
  });
});

describe("Dialog", () => {
  beforeEach(() => {
    // jsdom has no showModal(); emulate the open attribute the browser sets.
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    });
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    });
  });

  function Harness({ onClose }: { onClose?: () => void }) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button
          type="button"
          onClick={() => {
            setOpen(true);
          }}
        >
          Open
        </button>
        <Dialog
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) onClose?.();
          }}
          title="Edit"
          description="Change the name"
        >
          <input aria-label="Name" />
        </Dialog>
      </>
    );
  }

  it("opens modally with an accessible name and description, and closes from the close button", () => {
    render(<Harness />);
    const opener = screen.getByRole("button", { name: "Open" });
    opener.focus();
    fireEvent.click(opener);
    const dialog = screen.getByRole("dialog", { name: "Edit" });
    expect(dialog).toHaveAttribute("open");
    expect(dialog).toHaveAccessibleDescription("Change the name");
    fireEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it("closes on Escape (cancel event) and on backdrop click", () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    const dialog = screen.getByRole("dialog", { hidden: true });
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Open" }));
    fireEvent.click(dialog);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("confirm dialog is an alertdialog that focuses Cancel and confirms explicitly", () => {
    const onConfirm = vi.fn();
    render(
      <ConfirmDialog
        open
        onOpenChange={() => undefined}
        title="Delete?"
        description="This cannot be undone."
        confirmLabel="Delete"
        tone="destructive"
        onConfirm={onConfirm}
      />,
    );
    const dialog = screen.getByRole("alertdialog", { name: "Delete?" });
    expect(within(dialog).getByRole("button", { name: "Cancel" })).toHaveFocus();
    fireEvent.click(dialog);
    expect(onConfirm).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Delete" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});

describe("DropdownMenu", () => {
  function renderMenu(onSelect = vi.fn()) {
    render(
      <DropdownMenu
        trigger="Options"
        items={[
          { kind: "action", label: "Edit", onSelect },
          { kind: "separator" },
          { kind: "action", label: "Locked", onSelect, disabled: true },
          { kind: "link", label: "Profile", href: "/profile" },
        ]}
      />,
    );
    return onSelect;
  }

  it("exposes menu button semantics and opens with ArrowDown, focusing the first item", () => {
    renderMenu();
    const trigger = screen.getByRole("button", { name: "Options" });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("menuitem", { name: "Edit" })).toHaveFocus();
  });

  it("navigates with arrows, skips disabled items and closes on Escape returning focus", () => {
    renderMenu();
    const trigger = screen.getByRole("button", { name: "Options" });
    fireEvent.click(trigger);
    const menu = screen.getByRole("menu");
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(screen.getByRole("menuitem", { name: "Profile" })).toHaveFocus();
    fireEvent.keyDown(menu, { key: "ArrowDown" });
    expect(screen.getByRole("menuitem", { name: "Edit" })).toHaveFocus();
    fireEvent.keyDown(menu, { key: "Escape" });
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("runs actions, ignores disabled ones and closes on outside pointer down", () => {
    const onSelect = renderMenu();
    fireEvent.click(screen.getByRole("button", { name: "Options" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Locked" }));
    expect(onSelect).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit" }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Options" }));
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
});

describe("Tooltip", () => {
  it("describes its trigger on focus and dismisses with Escape", () => {
    render(
      <Tooltip content="More information">
        <button type="button">Help</button>
      </Tooltip>,
    );
    const trigger = screen.getByRole("button", { name: "Help" });
    const tooltip = screen.getByRole("tooltip", { hidden: true });
    expect(tooltip).not.toBeVisible();
    fireEvent.focus(trigger);
    expect(tooltip).toBeVisible();
    expect(trigger).toHaveAccessibleDescription("More information");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(tooltip).not.toBeVisible();
  });

  it("stays visible while either hover or keyboard focus remains", () => {
    render(
      <Tooltip content="More information">
        <button type="button">Help</button>
      </Tooltip>,
    );
    const trigger = screen.getByRole("button", { name: "Help" });
    const tooltip = screen.getByRole("tooltip", { hidden: true });
    const wrapper = trigger.parentElement as HTMLElement;
    fireEvent.pointerEnter(wrapper);
    fireEvent.focus(trigger);
    fireEvent.pointerLeave(wrapper);
    expect(tooltip).toBeVisible();
    fireEvent.pointerEnter(wrapper);
    fireEvent.blur(trigger);
    expect(tooltip).toBeVisible();
    fireEvent.pointerLeave(wrapper);
    expect(tooltip).not.toBeVisible();
  });
});

describe("Toast", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  function Trigger({ tone }: { tone: "success" | "error" }) {
    const { toast } = useToast();
    return (
      <button type="button" onClick={() => toast({ title: `${tone} message`, tone })}>
        Notify {tone}
      </button>
    );
  }

  it("announces through a persistent polite region and auto-dismisses non-errors", () => {
    render(
      <ToastProvider>
        <Trigger tone="success" />
      </ToastProvider>,
    );
    const region = screen.getByRole("region", { name: "Status messages" });
    expect(region).toHaveAttribute("aria-live", "polite");
    // The region must not reuse the accessible name of the candidate "Notifications" link.
    expect(screen.queryByRole("region", { name: "Notifications" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Notify success" }));
    expect(within(region).getByText("success message")).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(DEFAULT_TOAST_DURATION + 10);
    });
    expect(within(region).queryByText("success message")).not.toBeInTheDocument();
  });

  it("keeps error toasts until dismissed", () => {
    render(
      <ToastProvider>
        <Trigger tone="error" />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Notify error" }));
    act(() => {
      vi.advanceTimersByTime(DEFAULT_TOAST_DURATION * 3);
    });
    expect(screen.getByText("error message")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Dismiss notification" }));
    expect(screen.queryByText("error message")).not.toBeInTheDocument();
  });

  it("throws a clear error outside the provider", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() => render(<Trigger tone="success" />)).toThrow(
      "useToast must be used inside <ToastProvider>.",
    );
  });
});
