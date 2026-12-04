import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/cn";
import { Icon } from "../icons/icons";

/**
 * Form controls built on native elements (labels, validation and keyboard
 * behaviour come from the platform). `Field` wires the label, description and
 * error message to the control through ids, so screen readers announce them.
 */

const controlBase =
  "w-full rounded-(--control-radius) border border-(--control-border) bg-background text-foreground " +
  "text-(length:--control-font-size) placeholder:text-subtle-foreground " +
  "transition-colors duration-(--motion-feedback-duration) ease-(--motion-feedback-easing) " +
  "hover:border-muted-foreground disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-70 " +
  "aria-invalid:border-error";

export function fieldIds(id: string) {
  return { description: `${id}-description`, error: `${id}-error` };
}

/** `aria-describedby` value for a control rendered inside `Field`. */
export function describedBy(
  id: string,
  { description, error }: { description?: ReactNode; error?: ReactNode },
) {
  const ids = fieldIds(id);
  return (
    [description ? ids.description : null, error ? ids.error : null].filter(Boolean).join(" ") ||
    undefined
  );
}

export interface FieldProps {
  /** The id of the control inside the field. */
  readonly id: string;
  readonly label: ReactNode;
  readonly description?: ReactNode;
  readonly error?: ReactNode;
  readonly required?: boolean;
  readonly className?: string;
  readonly children: ReactNode;
}

export function Field({
  id,
  label,
  description,
  error,
  required,
  className,
  children,
}: FieldProps) {
  const ids = fieldIds(id);
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-label-lg text-foreground">
        {label}
        {required && (
          <span className="text-error ms-0.5" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {description && (
        <p id={ids.description} className="text-body-sm text-muted-foreground">
          {description}
        </p>
      )}
      {children}
      {error && (
        <p id={ids.error} className="text-body-sm text-error flex items-center gap-1.5">
          <Icon name="alert-circle" className="size-4" />
          {error}
        </p>
      )}
    </div>
  );
}

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

export function Input({ className, type = "text", ...rest }: InputProps) {
  return (
    <input
      type={type}
      className={cn(controlBase, "h-(--control-height) px-(--control-padding-x)", className)}
      {...rest}
    />
  );
}

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>;

export function Textarea({ className, rows = 4, ...rest }: TextareaProps) {
  return (
    <textarea
      rows={rows}
      className={cn(
        controlBase,
        "min-h-(--control-height) px-(--control-padding-x) py-2",
        className,
      )}
      {...rest}
    />
  );
}

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement>;

/** Native select: fully keyboard and screen-reader accessible on every platform. */
export function Select({ className, children, ...rest }: SelectProps) {
  return (
    <div className="relative">
      <select
        className={cn(
          controlBase,
          "h-(--control-height) appearance-none ps-(--control-padding-x) pe-9",
          className,
        )}
        {...rest}
      >
        {children}
      </select>
      <Icon
        name="chevron-down"
        className="text-muted-foreground pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2"
      />
    </div>
  );
}

export interface SearchFieldProps extends Omit<InputProps, "type"> {
  /** Accessible name; visually hidden unless `showLabel` is set. */
  readonly label: string;
  readonly showLabel?: boolean;
  readonly id: string;
}

export function SearchField({
  label,
  showLabel = false,
  id,
  className,
  ...rest
}: SearchFieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className={showLabel ? "text-label-lg text-foreground" : "sr-only"}>
        {label}
      </label>
      <div className="relative">
        <Icon
          name="search"
          className="text-muted-foreground pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2"
        />
        <input
          id={id}
          type="search"
          className={cn(controlBase, "h-(--control-height) ps-9 pe-(--control-padding-x)")}
          {...rest}
        />
      </div>
    </div>
  );
}
