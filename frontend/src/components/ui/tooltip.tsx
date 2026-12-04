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
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!visible) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setVisible(false);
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
        setVisible(true);
      }}
      onPointerLeave={() => {
        setVisible(false);
      }}
      onFocus={() => {
        setVisible(true);
      }}
      onBlur={() => {
        setVisible(false);
      }}
    >
      {cloneElement(children, { "aria-describedby": id })}
      <span
        id={id}
        role="tooltip"
        hidden={!visible}
        className={cn(
          "bg-foreground text-background text-body-xs pointer-events-none absolute start-1/2 z-50 w-max max-w-64 -translate-x-1/2 rounded-md px-2 py-1 shadow-md rtl:translate-x-1/2",
          side === "top" ? "bottom-full mb-2" : "top-full mt-2",
        )}
      >
        {content}
      </span>
    </span>
  );
}
