import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons/icons";
import { cn } from "@/lib/cn";
import { Breadcrumbs, type BreadcrumbItem } from "./breadcrumbs";

export interface PageHeaderProps {
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly breadcrumbs?: readonly BreadcrumbItem[];
  /** Status badges shown next to the title. */
  readonly meta?: ReactNode;
  readonly actions?: ReactNode;
  /** Decorative icon tile before the title (employer and Super Admin pages). */
  readonly icon?: IconName;
  readonly className?: string;
}

/** The page's single `h1`, with optional breadcrumbs, status and actions. */
export function PageHeader({
  title,
  description,
  breadcrumbs,
  meta,
  actions,
  icon,
  className,
}: PageHeaderProps) {
  return (
    <header className={cn("flex flex-col gap-3", className)}>
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-4">
          {icon && (
            <span
              aria-hidden="true"
              className="bg-primary text-primary-foreground mt-0.5 hidden size-12 shrink-0 items-center justify-center rounded-xl sm:flex"
            >
              <Icon name={icon} className="size-6" />
            </span>
          )}
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-h2 text-foreground break-words">{title}</h1>
              {meta}
            </div>
            {description && (
              <p className="text-body-md text-muted-foreground max-w-3xl">{description}</p>
            )}
          </div>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
