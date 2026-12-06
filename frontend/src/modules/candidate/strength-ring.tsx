import { cn } from "@/lib/cn";

/**
 * Circular profile-strength meter, as in the reference's Career Home. Exposed as a
 * progressbar with the value in text; the ring itself is decorative.
 */
export function StrengthRing({
  score,
  size = "md",
  className,
}: {
  readonly score: number;
  readonly size?: "sm" | "md";
  readonly className?: string;
}) {
  const value = Math.max(0, Math.min(100, Math.round(score)));
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  return (
    <div
      role="progressbar"
      aria-label="Profile strength"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      aria-valuetext={`${String(value)} out of 100`}
      className={cn("relative shrink-0", size === "sm" ? "size-20" : "size-28", className)}
    >
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={radius} fill="none" strokeWidth="9" className="stroke-muted" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - value / 100)}
          className="stroke-primary transition-[stroke-dashoffset] duration-(--duration-slow)"
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={cn("text-foreground tabular-nums", size === "sm" ? "text-h5" : "text-h3")}>
          {value}%
        </span>
        {size === "md" && <span className="text-body-xs text-muted-foreground">Complete</span>}
      </span>
    </div>
  );
}
