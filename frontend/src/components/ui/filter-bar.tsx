import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Layout for list filters: a search field, filter controls and actions that
 * wrap on narrow screens. Filtering logic belongs to the module that uses it.
 */
export function FilterBar({
  label,
  className,
  children,
  actions,
}: {
  /** Accessible name of the filter region, e.g. "Filter jobs". */
  label: string;
  className?: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div
      role="search"
      aria-label={label}
      className={cn("flex flex-wrap items-end gap-(--density-gap)", className)}
    >
      <div className="flex min-w-0 flex-1 flex-wrap items-end gap-(--density-gap)">{children}</div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
