"use client";

import { useId, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface SwitchProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "onChange" | "role" | "aria-checked" | "children"
> {
  readonly label: ReactNode;
  readonly description?: ReactNode;
  readonly checked?: boolean;
  readonly defaultChecked?: boolean;
  readonly onCheckedChange?: (checked: boolean) => void;
}

/**
 * On/off switch (WAI-ARIA `switch` role). Controlled with `checked` or
 * uncontrolled with `defaultChecked`. Space and Enter toggle it (native button).
 */
export function Switch({
  label,
  description,
  checked,
  defaultChecked = false,
  onCheckedChange,
  className,
  id,
  disabled,
  "aria-describedby": ariaDescribedBy,
  ...rest
}: SwitchProps) {
  const [internal, setInternal] = useState(defaultChecked);
  // Name from the label text only; the description becomes the accessible description.
  const baseId = useId();
  const labelId = `${baseId}-label`;
  const descriptionId = `${baseId}-description`;
  const describedByIds =
    [description ? descriptionId : null, ariaDescribedBy].filter(Boolean).join(" ") || undefined;
  const isOn = checked ?? internal;
  return (
    <label
      className={cn(
        "inline-flex min-h-(--target-min) cursor-pointer items-center gap-3",
        disabled && "cursor-not-allowed opacity-60",
        className,
      )}
    >
      <button
        type="button"
        role="switch"
        id={id}
        aria-checked={isOn}
        aria-labelledby={labelId}
        aria-describedby={describedByIds}
        disabled={disabled}
        onClick={() => {
          const next = !isOn;
          if (checked === undefined) setInternal(next);
          onCheckedChange?.(next);
        }}
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-transparent",
          "transition-colors duration-(--motion-feedback-duration) ease-(--motion-feedback-easing)",
          isOn ? "bg-primary" : "bg-input",
        )}
        {...rest}
      >
        <span
          aria-hidden="true"
          className={cn(
            "bg-background block size-5 rounded-full shadow-sm",
            "transition-transform duration-(--motion-feedback-duration) ease-(--motion-feedback-easing)",
            isOn ? "translate-x-5 rtl:-translate-x-5" : "translate-x-0",
          )}
        />
      </button>
      <span className="flex flex-col">
        <span id={labelId} className="text-body-md text-foreground">
          {label}
        </span>
        {description && (
          <span id={descriptionId} className="text-body-sm text-muted-foreground">
            {description}
          </span>
        )}
      </span>
    </label>
  );
}
