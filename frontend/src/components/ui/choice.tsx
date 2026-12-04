import { useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Checkbox and radio controls on native inputs, tinted with the brand
 * `accent-color`. Native inputs keep keyboard behaviour (Space, arrow keys in
 * radio groups) and form participation without custom scripting.
 */

const inputBase =
  "size-4 shrink-0 cursor-pointer accent-(--color-primary) disabled:cursor-not-allowed";

const rowBase =
  "inline-flex min-h-(--target-min) cursor-pointer items-center gap-2.5 text-body-md text-foreground has-disabled:cursor-not-allowed has-disabled:opacity-60";

export interface ChoiceProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  readonly label: ReactNode;
  readonly description?: ReactNode;
}

/**
 * The whole row stays the click target, but the accessible name comes from the label text only
 * (`aria-labelledby`); the description is exposed as the accessible description instead of
 * being folded into the name.
 */
function ChoiceRow({
  type,
  label,
  description,
  className,
  "aria-describedby": ariaDescribedBy,
  ...rest
}: ChoiceProps & { type: "checkbox" | "radio" }) {
  const baseId = useId();
  const labelId = `${baseId}-label`;
  const descriptionId = `${baseId}-description`;
  const describedByIds =
    [description ? descriptionId : null, ariaDescribedBy].filter(Boolean).join(" ") || undefined;
  return (
    <label className={cn(rowBase, description ? "items-start py-1" : undefined, className)}>
      <input
        type={type}
        className={cn(inputBase, description ? "mt-1" : undefined)}
        aria-labelledby={labelId}
        aria-describedby={describedByIds}
        {...rest}
      />
      <span className="flex flex-col">
        <span id={labelId}>{label}</span>
        {description && (
          <span id={descriptionId} className="text-body-sm text-muted-foreground">
            {description}
          </span>
        )}
      </span>
    </label>
  );
}

export function Checkbox(props: ChoiceProps) {
  return <ChoiceRow type="checkbox" {...props} />;
}

export function Radio(props: ChoiceProps) {
  return <ChoiceRow type="radio" {...props} />;
}

export interface ChoiceGroupProps {
  readonly legend: ReactNode;
  readonly description?: ReactNode;
  readonly orientation?: "vertical" | "horizontal";
  readonly className?: string;
  readonly children: ReactNode;
}

/** Groups checkboxes or radios under a fieldset legend (WCAG 1.3.1). */
export function ChoiceGroup({
  legend,
  description,
  orientation = "vertical",
  className,
  children,
}: ChoiceGroupProps) {
  return (
    <fieldset className={cn("flex flex-col gap-1", className)}>
      <legend className="text-label-lg text-foreground mb-1">{legend}</legend>
      {description && <p className="text-body-sm text-muted-foreground mb-1">{description}</p>}
      <div className={cn("flex", orientation === "vertical" ? "flex-col" : "flex-wrap gap-x-5")}>
        {children}
      </div>
    </fieldset>
  );
}
