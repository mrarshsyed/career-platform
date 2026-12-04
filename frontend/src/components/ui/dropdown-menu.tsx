"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "../icons/icons";

export type DropdownItem =
  | {
      readonly kind: "link";
      readonly label: string;
      readonly href: string;
      readonly icon?: IconName;
    }
  | {
      readonly kind: "action";
      readonly label: string;
      readonly onSelect: () => void;
      readonly icon?: IconName;
      readonly disabled?: boolean;
      readonly tone?: "default" | "destructive";
    }
  | { readonly kind: "separator" };

export interface DropdownMenuProps {
  /** Content of the trigger button. */
  readonly trigger: ReactNode;
  /** Accessible name of the trigger when its content is not text. */
  readonly triggerLabel?: string;
  readonly items: readonly DropdownItem[];
  readonly align?: "start" | "end";
  readonly triggerClassName?: string;
  /** Optional non-interactive header (e.g. the signed-in account). */
  readonly header?: ReactNode;
}

/**
 * Menu button (WAI-ARIA APG). Enter, Space or ArrowDown open the menu and focus
 * the first item; arrows, Home and End move; Escape and Tab close it and focus
 * returns to the trigger; a click outside closes it.
 */
export function DropdownMenu({
  trigger,
  triggerLabel,
  items,
  align = "end",
  triggerClassName,
  header,
}: DropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const menuItems = () =>
    Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>(
        '[role="menuitem"]:not([aria-disabled="true"])',
      ) ?? [],
    );

  useEffect(() => {
    if (!open) return;
    menuItems()[0]?.focus();
    function onPointerDown(event: PointerEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  function close(restoreFocus: boolean) {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  }

  function onMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const list = menuItems();
    const index = list.indexOf(document.activeElement as HTMLElement);
    const move = (next: number) => {
      event.preventDefault();
      list[(next + list.length) % list.length]?.focus();
    };
    if (event.key === "ArrowDown") move(index + 1);
    else if (event.key === "ArrowUp") move(index - 1);
    else if (event.key === "Home") move(0);
    else if (event.key === "End") move(list.length - 1);
    else if (event.key === "Escape") {
      event.preventDefault();
      close(true);
    } else if (event.key === "Tab") close(false);
  }

  const itemClass = (tone: "default" | "destructive" = "default") =>
    cn(
      "text-body-sm flex min-h-(--target-min) w-full items-center gap-3 px-3 py-2 text-start outline-none",
      "focus-visible:bg-muted hover:bg-muted aria-disabled:opacity-50",
      tone === "destructive" ? "text-error" : "text-foreground",
    );

  return (
    <div ref={rootRef} className="relative inline-flex">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={triggerLabel}
        onClick={() => {
          setOpen((value) => !value);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && !open) {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className={triggerClassName}
      >
        {trigger}
      </button>
      {open && (
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          tabIndex={-1}
          aria-label={triggerLabel}
          onKeyDown={onMenuKeyDown}
          className={cn(
            "bg-popover text-popover-foreground border-border absolute top-full z-50 mt-2 w-60 overflow-hidden rounded-(--card-radius) border py-1.5 shadow-xl",
            align === "end" ? "end-0" : "start-0",
          )}
        >
          {header && <div className="border-border border-b px-3 py-2.5">{header}</div>}
          {items.map((item, index) => {
            if (item.kind === "separator") {
              return (
                <div
                  key={`sep-${String(index)}`}
                  role="separator"
                  className="bg-border my-1 h-px"
                />
              );
            }
            const icon = item.icon && (
              <Icon name={item.icon} className="text-muted-foreground size-4" />
            );
            if (item.kind === "link") {
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  role="menuitem"
                  tabIndex={-1}
                  className={itemClass()}
                  onClick={() => {
                    close(false);
                  }}
                >
                  {icon}
                  {item.label}
                </Link>
              );
            }
            return (
              <button
                key={item.label}
                type="button"
                role="menuitem"
                tabIndex={-1}
                aria-disabled={item.disabled || undefined}
                className={itemClass(item.tone)}
                onClick={() => {
                  if (item.disabled) return;
                  item.onSelect();
                  close(true);
                }}
              >
                {icon}
                {item.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
