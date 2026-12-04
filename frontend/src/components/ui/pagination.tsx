import Link from "next/link";
import { cn } from "@/lib/cn";
import { Icon } from "../icons/icons";
import { buttonClasses } from "./button";

/** Page numbers to show, with `null` for a gap: 1 … 4 5 6 … 10. */
export function paginationRange(current: number, total: number, siblings = 1): (number | null)[] {
  if (total <= 0) return [];
  const pages = new Set<number>([1, total]);
  for (let page = current - siblings; page <= current + siblings; page += 1) {
    if (page >= 1 && page <= total) pages.add(page);
  }
  const sorted = [...pages].sort((a, b) => a - b);
  const result: (number | null)[] = [];
  sorted.forEach((page, index) => {
    const previous = sorted[index - 1];
    if (previous !== undefined && page - previous > 1) result.push(null);
    result.push(page);
  });
  return result;
}

export interface PaginationProps {
  readonly currentPage: number;
  readonly totalPages: number;
  /** Builds the URL of a page, so pagination works without JavaScript. */
  readonly hrefFor: (page: number) => string;
  readonly label?: string;
  readonly className?: string;
}

export function Pagination({
  currentPage,
  totalPages,
  hrefFor,
  label = "Pagination",
  className,
}: PaginationProps) {
  if (totalPages <= 1) return null;
  const previousDisabled = currentPage <= 1;
  const nextDisabled = currentPage >= totalPages;
  const edge = (
    disabled: boolean,
    page: number,
    text: string,
    icon: "chevron-left" | "chevron-right",
  ) =>
    disabled ? (
      <span aria-disabled="true" className={buttonClasses({ variant: "ghost", size: "sm" })}>
        {icon === "chevron-left" && <Icon name={icon} className="size-4" />}
        {text}
        {icon === "chevron-right" && <Icon name={icon} className="size-4" />}
      </span>
    ) : (
      <Link href={hrefFor(page)} className={buttonClasses({ variant: "ghost", size: "sm" })}>
        {icon === "chevron-left" && <Icon name={icon} className="size-4" />}
        {text}
        {icon === "chevron-right" && <Icon name={icon} className="size-4" />}
      </Link>
    );

  return (
    <nav aria-label={label} className={cn("flex items-center justify-center gap-1", className)}>
      {edge(previousDisabled, currentPage - 1, "Previous", "chevron-left")}
      <ul className="flex items-center gap-1">
        {paginationRange(currentPage, totalPages).map((page, index) =>
          page === null ? (
            <li
              key={`gap-${String(index)}`}
              aria-hidden="true"
              className="text-muted-foreground px-1"
            >
              …
            </li>
          ) : (
            <li key={page}>
              <Link
                href={hrefFor(page)}
                aria-current={page === currentPage ? "page" : undefined}
                aria-label={`Page ${String(page)}`}
                className={buttonClasses({
                  variant: page === currentPage ? "primary" : "ghost",
                  size: "sm",
                  iconOnly: true,
                })}
              >
                {page}
              </Link>
            </li>
          ),
        )}
      </ul>
      {edge(nextDisabled, currentPage + 1, "Next", "chevron-right")}
    </nav>
  );
}
