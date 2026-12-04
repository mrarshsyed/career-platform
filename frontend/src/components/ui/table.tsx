import type { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/**
 * Semantic data table. Row height follows the density tokens, so the same
 * table is airy in the candidate experience and compact for Super Admin.
 * The wrapper scrolls horizontally on narrow screens instead of the page.
 */
export function Table({
  caption,
  captionHidden = false,
  className,
  children,
}: {
  /** Required: names the table for assistive technology. */
  caption: ReactNode;
  captionHidden?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "border-border bg-card w-full overflow-x-auto rounded-(--card-radius) border",
        className,
      )}
    >
      <table className="text-body-sm w-full border-collapse text-start">
        <caption
          className={captionHidden ? "sr-only" : "text-label-lg text-foreground p-3 text-start"}
        >
          {caption}
        </caption>
        {children}
      </table>
    </div>
  );
}

export function TableHead({ className, ...rest }: HTMLAttributes<HTMLTableSectionElement>) {
  return <thead className={cn("bg-muted text-muted-foreground", className)} {...rest} />;
}

export function TableBody({ className, ...rest }: HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody className={cn("divide-border divide-y", className)} {...rest} />;
}

export function TableRow({ className, ...rest }: HTMLAttributes<HTMLTableRowElement>) {
  return <tr className={cn("h-(--density-row-height)", className)} {...rest} />;
}

export function TableHeaderCell({
  className,
  scope = "col",
  ...rest
}: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope={scope}
      className={cn("text-label-md px-3 py-2 text-start font-semibold", className)}
      {...rest}
    />
  );
}

export function TableCell({ className, ...rest }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn("text-foreground px-3 py-2", className)} {...rest} />;
}
