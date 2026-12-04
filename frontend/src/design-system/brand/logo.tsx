import { brand, type LogoVariant } from "@/config/brand";

interface LogoProps {
  readonly variant?: LogoVariant;
  /** "color" uses the brand gradient; "mono" inherits the current text color. */
  readonly tone?: "color" | "mono";
  readonly className?: string;
}

/**
 * Temporary, configurable brand identity (D-012). Renders the placeholder
 * monogram mark and/or the configured name. No permanent logo exists.
 */
export function Logo({ variant = "full", tone = "color", className = "" }: LogoProps) {
  const showMark = variant !== "wordmark";
  const showName = variant !== "mark";
  return (
    <span
      className={`inline-flex items-center gap-2.5 ${className}`}
      data-brand-status={brand.status}
      {...(variant === "mark" ? { role: "img", "aria-label": brand.name } : {})}
    >
      {showMark && (
        <span
          aria-hidden="true"
          className={`text-label-md inline-flex size-8 shrink-0 items-center justify-center rounded-lg font-bold ${
            tone === "color"
              ? "bg-(image:--brand-gradient) text-brand-foreground"
              : "border-2 border-current text-current"
          }`}
        >
          {brand.monogram}
        </span>
      )}
      {showName && <span className="text-h5 text-current">{brand.name}</span>}
    </span>
  );
}
