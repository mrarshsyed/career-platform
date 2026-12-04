"use client";

import { cloneElement, useEffect, useId, useState, type ReactElement } from "react";
import { cn } from "@/lib/cn";

export interface TooltipProps {
  readonly content: string;
  /** A single focusable element. It receives `aria-describedby`. */
  readonly children: ReactElement<{ "aria-describedby"?: string }>;
  readonly side?: "top" | "bottom";
}

/**
 * Supplementary text on hover and keyboard focus (WCAG 1.4.13): it stays while
 * hovered or focused and Escape dismisses it. Never put essential information
 * or interactive content in a tooltip; it is not available on touch devices.
 */
export function Tooltip({ content, children, side = "top" }: TooltipProps) {
  const id = useId();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const visible = (hovered || focused) && !dismissed;

  useEffect(() => {
    if (!visible) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setDismissed(true);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [visible]);

  return (
    // Hover and focus show supplementary text for the wrapped control; they are not interactions.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <span
      className="relative inline-flex"
      onPointerEnter={() => {
        if (!focused) setDismissed(false);
        setHovered(true);
      }}
      onPointerLeave={() => {
        setHovered(false);
      }}
      onFocus={() => {
        setDismissed(false);
        setFocused(true);
      }}
      onBlur={() => {
        setFocused(false);
      }}
    >
      {cloneElement(children, { "aria-describedby": id })}
      <span
        id={id}
        role="tooltip"
        hidden={!visible}
        className={cn(
          "bg-foreground text-background text-body-xs absolute start-1/2 z-50 w-max max-w-64 -translate-x-1/2 rounded-md px-2 py-1 shadow-md rtl:translate-x-1/2",
          // Extend the hover target across the gap between the trigger and the tooltip.
          "before:absolute before:inset-x-0 before:h-2 before:content-['']",
          side === "top" ? "bottom-full mb-2 before:top-full" : "top-full mt-2 before:bottom-full",
        )}
      >
        {content}
      </span>
    </span>
  );
}
