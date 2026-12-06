import { cn } from "@/lib/cn";
import { Icon } from "../icons/icons";

export type AvatarSize = "sm" | "md" | "lg";

const sizes: Record<AvatarSize, string> = {
  sm: "size-7 text-label-sm",
  md: "size-9 text-label-md",
  lg: "size-12 text-label-lg",
};

/** Up to two initials from a display name. */
export function initialsFrom(name: string): string {
  // Words that start with a letter only, so "Acme (Dubai)" gives "AD", not "A(".
  const parts = name
    .trim()
    .split(/\s+/)
    .map((part) => part.replace(/^[^\p{L}]+/u, ""))
    .filter(Boolean);
  const letters = parts.length > 1 ? [parts[0], parts[parts.length - 1]] : parts;
  return letters
    .map((part) => part?.[0] ?? "")
    .join("")
    .toUpperCase();
}

export interface AvatarProps {
  /** Person or organization name. Omit to render a generic placeholder. */
  readonly name?: string;
  readonly size?: AvatarSize;
  /** When the avatar sits next to the visible name, keep it decorative. */
  readonly decorative?: boolean;
  readonly className?: string;
}

/**
 * Initials avatar on the brand gradient (as in the reference). Photo avatars
 * are deferred until private storage exists (Package 2); no image is loaded.
 */
export function Avatar({ name, size = "md", decorative = false, className }: AvatarProps) {
  const label = name ?? "User";
  return (
    <span
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": label })}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-(image:--brand-gradient) font-semibold text-brand-foreground",
        sizes[size],
        className,
      )}
    >
      {name ? initialsFrom(name) : <Icon name="user" className="size-1/2" />}
    </span>
  );
}
