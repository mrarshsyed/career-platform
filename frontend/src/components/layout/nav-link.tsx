"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActivePath } from "@/config/navigation";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "../icons/icons";

/**
 * Brand-tinted active state shared by every navigation variant (reference:
 * `text-primary-700 bg-primary-50`). Brand palette steps are permitted for
 * brand accents (DESIGN_SYSTEM.md); dark equivalents keep AA contrast.
 */
export const activeNavClass =
  "bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-200";

export type NavLinkVariant = "top" | "bottom" | "sidebar";

export interface AreaNavLinkProps {
  readonly href: string;
  readonly basePath: string;
  readonly label: string;
  readonly icon: IconName;
  readonly variant: NavLinkVariant;
  /** Marks a planned, not yet implemented module. */
  readonly unavailable?: boolean;
  readonly onNavigate?: () => void;
}

/**
 * Navigation link that knows whether it is the current page (`aria-current`).
 * The only client-side part of the shells' navigation.
 */
export function AreaNavLink({
  href,
  basePath,
  label,
  icon,
  variant,
  unavailable = false,
  onNavigate,
}: AreaNavLinkProps) {
  const pathname = usePathname();
  const active = isActivePath(pathname, href, basePath);

  if (variant === "bottom") {
    return (
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        onClick={onNavigate}
        className={cn(
          "text-label-sm flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-lg px-1 text-center",
          "transition-colors duration-(--motion-hover-duration) ease-(--motion-hover-easing)",
          active
            ? "text-primary-700 dark:text-primary-200"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <span
          className={cn(
            "flex h-7 w-12 items-center justify-center rounded-full",
            active && activeNavClass,
          )}
        >
          <Icon name={icon} className="size-5" />
        </span>
        <span className="max-w-full truncate">{label}</span>
      </Link>
    );
  }

  if (variant === "top") {
    return (
      <Link
        href={href}
        aria-current={active ? "page" : undefined}
        onClick={onNavigate}
        className={cn(
          "text-label-lg relative inline-flex min-h-(--target-min) items-center rounded-lg px-3.5 py-2",
          "transition-colors duration-(--motion-hover-duration) ease-(--motion-hover-easing)",
          active ? activeNavClass : "text-muted-foreground hover:bg-muted hover:text-foreground",
        )}
      >
        {label}
        {active && (
          <span
            aria-hidden="true"
            className="bg-primary absolute inset-x-3 bottom-1 h-0.5 rounded-full"
          />
        )}
      </Link>
    );
  }

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
      className={cn(
        "flex min-h-(--control-height) items-center gap-3 rounded-lg px-3 text-(length:--control-font-size) font-medium",
        "transition-colors duration-(--motion-hover-duration) ease-(--motion-hover-easing)",
        active ? activeNavClass : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <Icon name={icon} className="size-[1.125rem]" />
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {unavailable && (
        <span className="text-label-sm text-muted-foreground">
          Soon<span className="sr-only">, not available yet</span>
        </span>
      )}
    </Link>
  );
}
