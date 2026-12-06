import { Icon, type IconName } from "@/components/icons/icons";
import { cn } from "@/lib/cn";

/**
 * A row of counts above a list (Figma's stats row). Only counts derived from data the
 * page has already loaded: no estimate, trend or metric the platform does not have.
 */
export interface StatTile {
  readonly label: string;
  readonly value: number;
  readonly icon: IconName;
  readonly tone?: "neutral" | "primary" | "success" | "warning";
}

const tones = {
  neutral: "bg-muted text-muted-foreground",
  primary: "bg-accent text-accent-foreground",
  success: "bg-success-surface text-success-surface-foreground",
  warning: "bg-warning-surface text-warning-surface-foreground",
} as const;

export function StatTiles({
  label,
  items,
  className,
}: {
  /** Names the group for assistive technology, e.g. "Job summary". */
  readonly label: string;
  readonly items: readonly StatTile[];
  readonly className?: string;
}) {
  return (
    <dl aria-label={label} className={cn("grid grid-cols-2 gap-3 lg:grid-cols-4", className)}>
      {items.map((item) => (
        <div
          key={item.label}
          className="border-border bg-card relative flex flex-col-reverse justify-center rounded-(--card-radius) border p-4 ps-17"
        >
          <dt className="text-body-sm text-muted-foreground">
            <span
              aria-hidden="true"
              className={cn(
                "absolute start-4 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-lg",
                tones[item.tone ?? "neutral"],
              )}
            >
              <Icon name={item.icon} />
            </span>
            {item.label}
          </dt>
          <dd className="text-h4 text-foreground tabular-nums">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
