"use client";

// APG tabs: each tab panel is focusable (tabIndex 0) so its content is reachable
// even when it has no focusable children.
/* eslint-disable jsx-a11y/no-noninteractive-tabindex */

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface TabItem {
  readonly id: string;
  readonly label: ReactNode;
  readonly content: ReactNode;
  readonly disabled?: boolean;
}

export interface TabsProps {
  readonly items: readonly TabItem[];
  /** Accessible name of the tab list. */
  readonly label: string;
  readonly defaultValue?: string;
  readonly className?: string;
}

/**
 * WAI-ARIA tabs with automatic activation: arrow keys move between tabs
 * (mirrored in RTL), Home and End jump to the first and last tab, and only the
 * selected tab is in the Tab sequence (roving tabindex).
 */
export function Tabs({ items, label, defaultValue, className }: TabsProps) {
  const baseId = useId();
  const enabled = items.filter((item) => !item.disabled);
  const [selection, setSelected] = useState(defaultValue);
  const selected = enabled.find((item) => item.id === selection)?.id ?? enabled[0]?.id;
  const listRef = useRef<HTMLDivElement>(null);

  function focusTab(id: string) {
    setSelected(id);
    listRef.current?.querySelector<HTMLButtonElement>(`[data-tab-id="${CSS.escape(id)}"]`)?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const index = enabled.findIndex((item) => item.id === selected);
    if (index === -1 || enabled.length === 0) return;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const forward = rtl ? "ArrowLeft" : "ArrowRight";
    const backward = rtl ? "ArrowRight" : "ArrowLeft";
    let next: number | null = null;
    if (event.key === forward) next = (index + 1) % enabled.length;
    else if (event.key === backward) next = (index - 1 + enabled.length) % enabled.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = enabled.length - 1;
    const target = next === null ? undefined : enabled[next];
    if (target) {
      event.preventDefault();
      focusTab(target.id);
    }
  }

  return (
    <div className={className}>
      <div
        ref={listRef}
        role="tablist"
        aria-label={label}
        className="border-border flex gap-1 overflow-x-auto border-b"
      >
        {items.map((item) => {
          const isSelected = item.id === selected;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`${baseId}-tab-${item.id}`}
              data-tab-id={item.id}
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel-${item.id}`}
              tabIndex={isSelected ? 0 : -1}
              disabled={item.disabled}
              onKeyDown={onKeyDown}
              onClick={() => {
                setSelected(item.id);
              }}
              className={cn(
                "text-label-lg relative -mb-px min-h-(--target-min) border-b-2 px-3 py-2 whitespace-nowrap",
                "transition-colors duration-(--motion-hover-duration) ease-(--motion-hover-easing) disabled:opacity-50",
                isSelected
                  ? "border-primary text-foreground"
                  : "text-muted-foreground hover:text-foreground border-transparent",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          role="tabpanel"
          id={`${baseId}-panel-${item.id}`}
          aria-labelledby={`${baseId}-tab-${item.id}`}
          hidden={item.id !== selected}
          tabIndex={0}
          className="pt-4"
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}
