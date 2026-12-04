import Link from "next/link";
import { cn } from "@/lib/cn";
import { Icon } from "../icons/icons";

export interface BreadcrumbItem {
  readonly label: string;
  /** Omit for the current page (the last item). */
  readonly href?: string;
}

export function Breadcrumbs({
  items,
  className,
  label = "Breadcrumb",
}: {
  items: readonly BreadcrumbItem[];
  className?: string;
  /** Override only when a page shows more than one breadcrumb trail. */
  label?: string;
}) {
  if (items.length === 0) return null;
  return (
    <nav aria-label={label} className={className}>
      <ol className="text-body-sm flex flex-wrap items-center gap-1.5">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={`${item.label}-${String(index)}`} className="flex items-center gap-1.5">
              {index > 0 && <Icon name="chevron-right" className="text-subtle-foreground size-4" />}
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="text-muted-foreground hover:text-foreground font-medium"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={isLast ? "page" : undefined}
                  className={cn(
                    "font-medium",
                    isLast ? "text-foreground" : "text-muted-foreground",
                  )}
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
