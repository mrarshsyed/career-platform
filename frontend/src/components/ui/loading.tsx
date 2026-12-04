import { cn } from "@/lib/cn";

/**
 * Loading indicators. The spinner rotates only when motion is allowed; with
 * reduced motion the motion tokens are 0 ms and the text label carries the
 * state (D-016).
 */
export function Spinner({ label = "Loading", className }: { label?: string; className?: string }) {
  return (
    <span
      role="status"
      className={cn("text-muted-foreground inline-flex items-center gap-2", className)}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-5 animate-spin motion-reduce:animate-none"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      >
        <circle cx="12" cy="12" r="9" className="opacity-25" />
        <path d="M12 3a9 9 0 0 1 9 9" />
      </svg>
      <span className="text-body-sm">{label}</span>
    </span>
  );
}

/** Placeholder block for content that is loading. Decorative: pair it with a status label. */
export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "bg-muted block animate-pulse rounded-md motion-reduce:animate-none",
        className,
      )}
    />
  );
}

/** Route-level loading state: an announced label plus layout-shaped skeletons. */
export function LoadingState({
  label = "Loading content",
  rows = 3,
}: {
  label?: string;
  rows?: number;
}) {
  return (
    <div className="flex flex-col gap-(--density-section-gap)" aria-busy="true">
      <Spinner label={label} />
      <div className="flex flex-col gap-3">
        <Skeleton className="h-8 w-1/3" />
        {Array.from({ length: rows }, (_, index) => (
          <Skeleton key={index} className="h-20 w-full" />
        ))}
      </div>
    </div>
  );
}
