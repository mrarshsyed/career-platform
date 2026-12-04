import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "../icons/icons";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "destructive" | "link";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-(--control-radius) font-medium whitespace-nowrap select-none " +
  "transition-colors duration-(--motion-hover-duration) ease-(--motion-hover-easing) " +
  "disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-(--button-primary-background) text-(--button-primary-foreground) shadow-xs hover:bg-(--button-primary-background-hover)",
  secondary: "bg-secondary text-secondary-foreground hover:bg-muted",
  outline: "border border-input bg-card text-card-foreground hover:bg-muted",
  ghost: "text-muted-foreground hover:bg-muted hover:text-foreground",
  destructive: "bg-destructive text-destructive-foreground shadow-xs hover:opacity-90",
  link: "text-link underline-offset-4 hover:underline",
};

// Heights follow the density tokens (D-015); never below the minimum target size.
const sizes: Record<ButtonSize, string> = {
  sm: "min-h-(--target-min) h-[calc(var(--control-height)*0.85)] px-[calc(var(--control-padding-x)*0.75)] text-label-md",
  md: "h-(--control-height) px-(--control-padding-x) text-(length:--control-font-size)",
  lg: "min-h-(--target-min) h-[calc(var(--control-height)*1.15)] px-[calc(var(--control-padding-x)*1.35)] text-body-md",
};

const iconSizes: Record<ButtonSize, string> = {
  sm: "size-[max(calc(var(--control-height)*0.85),var(--target-min))]",
  md: "size-(--control-height)",
  lg: "size-[calc(var(--control-height)*1.15)]",
};

/** Class names for anything that should look like a button (links included). */
export function buttonClasses({
  variant = "primary",
  size = "md",
  iconOnly = false,
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  iconOnly?: boolean;
  className?: string;
} = {}): string {
  return cn(base, variants[variant], iconOnly ? iconSizes[size] : sizes[size], className);
}

interface CommonProps {
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly leadingIcon?: IconName;
  readonly trailingIcon?: IconName;
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, CommonProps {}

function Content({
  leadingIcon,
  trailingIcon,
  children,
}: Pick<CommonProps, "leadingIcon" | "trailingIcon"> & { children?: ReactNode }) {
  return (
    <>
      {leadingIcon && <Icon name={leadingIcon} className="size-4" />}
      {children}
      {trailingIcon && <Icon name={trailingIcon} className="size-4" />}
    </>
  );
}

export function Button({
  variant,
  size,
  leadingIcon,
  trailingIcon,
  className,
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  return (
    <button type={type} className={buttonClasses({ variant, size, className })} {...rest}>
      <Content leadingIcon={leadingIcon} trailingIcon={trailingIcon}>
        {children}
      </Content>
    </button>
  );
}

export interface ButtonLinkProps extends ComponentProps<typeof Link>, CommonProps {}

/** A navigation link styled as a button. Use for navigation, `Button` for actions. */
export function ButtonLink({
  variant,
  size,
  leadingIcon,
  trailingIcon,
  className,
  children,
  ...rest
}: ButtonLinkProps) {
  return (
    <Link className={buttonClasses({ variant, size, className })} {...rest}>
      <Content leadingIcon={leadingIcon} trailingIcon={trailingIcon}>
        {children}
      </Content>
    </Link>
  );
}

export interface IconButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children" | "aria-label"
> {
  /** Required: icon-only controls need an accessible name. */
  readonly label: string;
  readonly icon: IconName;
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
}

export function IconButton({
  label,
  icon,
  variant = "ghost",
  size = "md",
  className,
  type = "button",
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={buttonClasses({ variant, size, iconOnly: true, className })}
      {...rest}
    >
      <Icon name={icon} className="size-[1.125rem]" />
    </button>
  );
}

export interface IconLinkProps extends Omit<
  ComponentProps<typeof Link>,
  "children" | "aria-label"
> {
  readonly label: string;
  readonly icon: IconName;
  readonly variant?: ButtonVariant;
  readonly size?: ButtonSize;
}

/** Icon-only navigation link with a required accessible name. */
export function IconLink({
  label,
  icon,
  variant = "ghost",
  size = "md",
  className,
  ...rest
}: IconLinkProps) {
  return (
    <Link
      aria-label={label}
      title={label}
      className={buttonClasses({ variant, size, iconOnly: true, className })}
      {...rest}
    >
      <Icon name={icon} className="size-[1.125rem]" />
    </Link>
  );
}
