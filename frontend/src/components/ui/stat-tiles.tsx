import { useId } from "react";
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

/**
 * The employer and Super Admin lists return at most this many rows, newest first
 * (`MAX_ROWS` / `MAX_EMPLOYER_ROWS` in the backend views), and say nothing about rows
 * beyond it. A full page therefore means more may exist.
 */
export const LIST_ROW_LIMIT = 200;

/** What the counts are counts of: the rows the page loaded, not every record. */
export interface StatScope {
  readonly shown: number;
  readonly noun: { readonly one: string; readonly many: string };
  readonly limit?: number;
}

export function rowsShown({ shown, noun }: StatScope): string {
  return `${String(shown)} ${shown === 1 ? noun.one : noun.many}`;
}

export function isFullPage({ shown, limit = LIST_ROW_LIMIT }: StatScope): boolean {
  return shown >= limit;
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
  scope,
  className,
}: {
  /** Names the group for assistive technology, e.g. "Job summary". */
  readonly label: string;
  readonly items: readonly StatTile[];
  /** When the counts come from a capped list, say so next to them. */
  readonly scope?: StatScope;
  readonly className?: string;
}) {
  const id = useId();
  const tiles = (
    <dl
      aria-label={label}
      aria-describedby={scope ? `${id}-scope` : undefined}
      className={cn("grid grid-cols-2 gap-3 lg:grid-cols-4", !scope && className)}
    >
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
  if (!scope) return tiles;
  const { many } = scope.noun;
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {tiles}
      <p id={`${id}-scope`} className="text-body-sm text-muted-foreground">
        Counts of the {rowsShown(scope)} shown.
        {isFullPage(scope) &&
          ` Only the latest ${String(scope.limit ?? LIST_ROW_LIMIT)} ${many} are listed. More may exist and are not counted here.`}
      </p>
    </div>
  );
}
