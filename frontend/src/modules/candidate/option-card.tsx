import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons/icons";
import { cn } from "@/lib/cn";

/**
 * A radio choice drawn as a card (Figma onboarding entry and career direction).
 * The native radio stays in the form, so keyboard use, form data and the
 * accessible name ("label, description") are those of a plain radio button.
 */
export function OptionCard({
  name,
  value,
  label,
  description,
  icon,
  badge,
  defaultChecked,
}: {
  readonly name: string;
  readonly value: string;
  readonly label: string;
  readonly description?: string;
  readonly icon?: IconName;
  readonly badge?: ReactNode;
  readonly defaultChecked?: boolean;
}) {
  const descriptionId = `${name}-${value}-description`;
  const labelId = `${name}-${value}-label`;
  return (
    <label
      className={cn(
        "group border-border bg-card relative flex cursor-pointer items-start gap-3 rounded-(--card-radius) border p-4",
        "transition-colors duration-(--duration-fast) hover:border-primary-300",
        "has-[:checked]:border-primary has-[:checked]:bg-primary-50/60 dark:has-[:checked]:bg-primary-950/40",
        "has-[:focus-visible]:outline-(length:--focus-ring-width) has-[:focus-visible]:outline-(--focus-ring-color) has-[:focus-visible]:outline-offset-(--focus-ring-offset) has-[:focus-visible]:outline-solid",
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        aria-labelledby={labelId}
        aria-describedby={description ? descriptionId : undefined}
        className="peer absolute inset-0 m-0 size-full cursor-pointer appearance-none rounded-(--card-radius) opacity-0"
      />
      {icon && (
        <span
          aria-hidden="true"
          className="bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300 flex size-10 shrink-0 items-center justify-center rounded-lg"
        >
          <Icon name={icon} />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-label-lg text-foreground flex flex-wrap items-center gap-2">
          <span id={labelId}>{label}</span>
          {badge}
        </span>
        {description && (
          <span id={descriptionId} className="text-body-sm text-muted-foreground">
            {description}
          </span>
        )}
      </span>
      <span
        aria-hidden="true"
        className={cn(
          "border-border mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2",
          "peer-checked:border-primary peer-checked:bg-primary text-primary-foreground",
        )}
      >
        <Icon name="check" className="size-3 opacity-0 group-has-[:checked]:opacity-100" />
      </span>
    </label>
  );
}
