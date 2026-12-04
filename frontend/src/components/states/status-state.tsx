import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "../icons/icons";
import { Badge } from "../ui/badge";

/**
 * Full-region states required by D-005: empty, error, unavailable,
 * permission denied and not found. Each pairs an icon with explicit text, so
 * meaning never depends on color.
 */
export type StatusKind = "empty" | "error" | "unavailable" | "permission-denied" | "not-found";

const kinds: Record<StatusKind, { icon: IconName; iconClass: string }> = {
  empty: { icon: "inbox", iconClass: "bg-muted text-muted-foreground" },
  error: { icon: "alert-circle", iconClass: "bg-error-surface text-error-surface-foreground" },
  unavailable: { icon: "lock", iconClass: "bg-accent text-accent-foreground" },
  "permission-denied": {
    icon: "shield",
    iconClass: "bg-warning-surface text-warning-surface-foreground",
  },
  "not-found": { icon: "compass", iconClass: "bg-muted text-muted-foreground" },
};

export interface StatusStateProps {
  readonly kind: StatusKind;
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly action?: ReactNode;
  readonly badge?: ReactNode;
  /** Heading level: use 1 when the state is the page's main content. */
  readonly headingLevel?: 1 | 2 | 3;
  readonly className?: string;
  readonly children?: ReactNode;
}

export function StatusState({
  kind,
  title,
  description,
  action,
  badge,
  headingLevel = 2,
  className,
  children,
}: StatusStateProps) {
  const { icon, iconClass } = kinds[kind];
  const Heading = `h${String(headingLevel)}` as "h1" | "h2" | "h3";
  return (
    <section
      data-state={kind}
      className={cn(
        "border-border bg-card flex flex-col items-center gap-4 rounded-(--card-radius) border border-dashed px-6 py-12 text-center",
        className,
      )}
    >
      <span className={cn("inline-flex size-12 items-center justify-center rounded-xl", iconClass)}>
        <Icon name={icon} className="size-6" />
      </span>
      {badge}
      <div className="flex max-w-lg flex-col gap-2">
        <Heading className="text-h4 text-foreground">{title}</Heading>
        {description && <p className="text-body-md text-muted-foreground">{description}</p>}
      </div>
      {children}
      {action && <div className="flex flex-wrap justify-center gap-2">{action}</div>}
    </section>
  );
}

export function EmptyState(props: Omit<StatusStateProps, "kind">) {
  return <StatusState kind="empty" {...props} />;
}

export function ErrorState(props: Omit<StatusStateProps, "kind">) {
  return <StatusState kind="error" {...props} />;
}

export function PermissionDeniedState({
  title = "You do not have access to this page",
  description = "Ask an administrator of your organization if you need access.",
  ...props
}: Partial<Omit<StatusStateProps, "kind">>) {
  return (
    <StatusState kind="permission-denied" title={title} description={description} {...props} />
  );
}

export function NotFoundState({
  title = "Page not found",
  description = "This page could not be found.",
  ...props
}: Partial<Omit<StatusStateProps, "kind">>) {
  return <StatusState kind="not-found" title={title} description={description} {...props} />;
}

export interface UnavailableStateProps extends Partial<Omit<StatusStateProps, "kind">> {
  /** The feature or module name, e.g. "Opportunities". */
  readonly feature: string;
  /** Delivery package that will implement it (docs/delivery/PRODUCTION_LAUNCH.md). */
  readonly plannedPackage?: number;
}

/**
 * A feature that is planned but not built. Says so plainly and never shows
 * sample data, so a preview cannot be mistaken for a working feature.
 */
export function UnavailableState({
  feature,
  plannedPackage,
  title,
  description,
  ...props
}: UnavailableStateProps) {
  return (
    <StatusState
      kind="unavailable"
      title={title ?? `${feature} is not available yet`}
      description={
        description ??
        "This area is part of the application layout only. The feature itself has not been built, so there is nothing to show or do here yet."
      }
      badge={
        <Badge tone="outline">
          {plannedPackage ? `Planned · Package ${String(plannedPackage)}` : "Planned"}
        </Badge>
      }
      {...props}
    />
  );
}
