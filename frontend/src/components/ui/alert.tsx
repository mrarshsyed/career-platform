import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "../icons/icons";

export type AlertTone = "info" | "success" | "warning" | "error";

const tones: Record<AlertTone, { className: string; icon: IconName }> = {
  info: {
    className: "bg-info-surface text-info-surface-foreground border-info-border",
    icon: "info",
  },
  success: {
    className: "bg-success-surface text-success-surface-foreground border-success-border",
    icon: "check-circle",
  },
  warning: {
    className: "bg-warning-surface text-warning-surface-foreground border-warning-border",
    icon: "alert-triangle",
  },
  error: {
    className: "bg-error-surface text-error-surface-foreground border-error-border",
    icon: "alert-circle",
  },
};

export interface AlertProps {
  readonly tone?: AlertTone;
  readonly title?: ReactNode;
  readonly children?: ReactNode;
  readonly action?: ReactNode;
  /**
   * "status" (polite) or "alert" (assertive) for messages that appear after
   * user interaction; "none" for static notices rendered with the page.
   */
  readonly live?: "status" | "alert" | "none";
  readonly className?: string;
}

/** Inline message. Tone is conveyed by icon and text as well as color. */
export function Alert({
  tone = "info",
  title,
  children,
  action,
  live = "none",
  className,
}: AlertProps) {
  const { className: toneClass, icon } = tones[tone];
  return (
    <div
      role={live === "none" ? "note" : live}
      className={cn(
        "flex items-start gap-3 rounded-(--card-radius) border px-4 py-3",
        toneClass,
        className,
      )}
    >
      <Icon name={icon} className="mt-0.5 size-5" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        {title && <p className="text-label-lg">{title}</p>}
        {children && <div className="text-body-sm">{children}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
