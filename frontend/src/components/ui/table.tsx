"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type TdHTMLAttributes,
  type ThHTMLAttributes,
} from "react";
import { cn } from "@/lib/cn";

/**
 * Semantic data table. Row height follows the density tokens, so the same
 * table is airy in the candidate experience and compact for Super Admin.
 * The wrapper scrolls horizontally on narrow screens instead of the page.
 *
 * `stack`: below the `sm` breakpoint each row becomes a card and every cell shows
 * its column name (`TableCell label`). Changing a table's CSS display can remove its
 * table semantics in some browsers, so stacked tables also carry explicit ARIA
 * table roles. The visible column names are `aria-hidden`: the column headers
 * already name each cell for assistive technology.
 */
const StackContext = createContext(false);

export function Table({
  caption,
  captionHidden = false,
  stack = false,
  className,
  children,
}: {
  /** Required: names the table for assistive technology. */
  caption: ReactNode;
  captionHidden?: boolean;
  stack?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLTableCaptionElement>(null);
  const [scrolls, setScrolls] = useState(false);
  const [regionName, setRegionName] = useState<string>();
  // A wrapper that scrolls must be reachable by keyboard (WCAG 2.1.1). Only then does
  // it become a focusable region, named after the caption, so tables that fit add
  // no extra tab stop.
  useEffect(() => {
    const element = scroller.current;
    if (!element || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      setScrolls(element.scrollWidth > element.clientWidth + 1);
      setRegionName(captionRef.current?.textContent ?? undefined);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    const table = element.firstElementChild;
    if (table) observer.observe(table);
    measure();
    return () => {
      observer.disconnect();
    };
  }, []);
  return (
    <StackContext.Provider value={stack}>
      <div
        ref={scroller}
        // The rule cannot see the conditional role: tabIndex is set only together with
        // role="region" and a name, the pattern WCAG gives for a scrollable region.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={scrolls ? 0 : undefined}
        role={scrolls ? "region" : undefined}
        aria-label={scrolls ? regionName : undefined}
        className={cn(
          "border-border bg-card w-full overflow-x-auto rounded-(--card-radius) border",
          className,
        )}
      >
        <table
          role={stack ? "table" : undefined}
          className={cn("text-body-sm w-full border-collapse text-start", stack && "max-sm:block")}
        >
          <caption
            ref={captionRef}
            className={
              captionHidden
                ? "sr-only"
                : cn("text-label-lg text-foreground p-3 text-start", stack && "max-sm:block")
            }
          >
            {caption}
          </caption>
          {children}
        </table>
      </div>
    </StackContext.Provider>
  );
}

export function TableHead({ className, ...rest }: HTMLAttributes<HTMLTableSectionElement>) {
  const stack = useContext(StackContext);
  return (
    <thead
      role={stack ? "rowgroup" : undefined}
      className={cn("bg-muted/60 text-muted-foreground", stack && "max-sm:sr-only", className)}
      {...rest}
    />
  );
}

export function TableBody({ className, ...rest }: HTMLAttributes<HTMLTableSectionElement>) {
  const stack = useContext(StackContext);
  return (
    <tbody
      role={stack ? "rowgroup" : undefined}
      className={cn("divide-border divide-y", stack && "max-sm:block", className)}
      {...rest}
    />
  );
}

export function TableRow({ className, ...rest }: HTMLAttributes<HTMLTableRowElement>) {
  const stack = useContext(StackContext);
  return (
    <tr
      role={stack ? "row" : undefined}
      className={cn(
        "h-(--density-row-height) transition-colors duration-(--duration-fast)",
        "[tbody_&]:hover:bg-muted/40",
        stack && "max-sm:flex max-sm:h-auto max-sm:flex-col max-sm:gap-1.5 max-sm:p-3",
        className,
      )}
      {...rest}
    />
  );
}

export function TableHeaderCell({
  className,
  scope = "col",
  ...rest
}: ThHTMLAttributes<HTMLTableCellElement>) {
  const stack = useContext(StackContext);
  return (
    <th
      scope={scope}
      role={stack ? "columnheader" : undefined}
      className={cn(
        "text-label-sm px-3 py-2.5 text-start font-semibold tracking-wide uppercase",
        className,
      )}
      {...rest}
    />
  );
}

export function TableCell({
  className,
  label,
  primary = false,
  children,
  ...rest
}: TdHTMLAttributes<HTMLTableCellElement> & {
  /** Column name shown before the value when a stacked table is narrow. */
  readonly label?: string;
  /** The row's main cell (usually the name): shown first and without a column name. */
  readonly primary?: boolean;
}) {
  const stack = useContext(StackContext);
  return (
    <td
      role={stack ? "cell" : undefined}
      className={cn(
        "text-foreground px-3 py-2",
        stack && "max-sm:flex max-sm:items-baseline max-sm:gap-3 max-sm:p-0",
        stack && primary && "max-sm:pb-1",
        className,
      )}
      {...rest}
    >
      {stack && label && !primary && (
        <span
          aria-hidden="true"
          className="text-label-sm text-muted-foreground w-28 shrink-0 sm:hidden"
        >
          {label}
        </span>
      )}
      {stack ? <span className="min-w-0">{children}</span> : children}
    </td>
  );
}
