import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type BadgeTone =
  "neutral" | "primary" | "success" | "warning" | "error" | "info" | "outline";

const tones: Record<BadgeTone, string> = {
  neutral: "bg-muted text-muted-foreground border-transparent",
  primary: "bg-accent text-accent-foreground border-transparent",
  success: "bg-success-surface text-success-surface-foreground border-success-border",
  warning: "bg-warning-surface text-warning-surface-foreground border-warning-border",
  error: "bg-error-surface text-error-surface-foreground border-error-border",
  info: "bg-info-surface text-info-surface-foreground border-info-border",
  outline: "bg-transparent text-muted-foreground border-border",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  readonly tone?: BadgeTone;
  /** A small leading dot in the current colour, for status labels. Decorative. */
  readonly dot?: boolean;
}

/** Short status label. Meaning must be in the text, never in color alone. */
export function Badge({ tone = "neutral", dot = false, className, children, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        "text-label-sm inline-flex items-center gap-1 rounded-(--badge-radius) border px-2 py-0.5 whitespace-nowrap",
        tones[tone],
        className,
      )}
      {...rest}
    >
      {dot && <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />}
      {children}
    </span>
  );
}
