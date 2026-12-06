import { Icon } from "@/components/icons/icons";
import { cn } from "@/lib/cn";
import { STEP_LABELS } from "./onboarding-steps";

/**
 * Onboarding progress (Figma step rail). Desktop: a vertical list of numbered
 * steps. Narrow screens: a progress bar with numbered dots; the step names stay
 * available to assistive technology. Done and current come from the server's
 * saved progress, never from local guesses.
 */
export function OnboardingRail({
  steps,
  current,
  completed,
  index,
  total,
}: {
  readonly steps: readonly string[];
  readonly current: string;
  readonly completed: readonly string[];
  readonly index: number;
  readonly total: number;
}) {
  const percent = total > 0 ? Math.round(((index - 1) / total) * 100) : 0;
  return (
    <nav aria-label="Onboarding steps" className="flex flex-col gap-3 lg:sticky lg:top-24">
      <div className="flex flex-col gap-2">
        <p className="text-label-md text-muted-foreground">
          Step {String(index)} of {String(total)}
        </p>
        <div aria-hidden="true" className="bg-muted h-1.5 w-full overflow-hidden rounded-full">
          <div
            className="bg-primary h-full rounded-full transition-[width] duration-(--duration-slow)"
            style={{ width: `${String(percent)}%` }}
          />
        </div>
      </div>
      <ol className="flex flex-wrap gap-1.5 lg:flex-col lg:gap-0.5">
        {steps.map((step, position) => {
          const isCurrent = step === current;
          const done = completed.includes(step) && !isCurrent;
          return (
            <li
              key={step}
              className={cn(
                "flex items-center gap-3 rounded-lg lg:px-2 lg:py-1.5",
                isCurrent && "lg:bg-primary-50 dark:lg:bg-primary-950/50",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "text-label-sm flex size-7 shrink-0 items-center justify-center rounded-full border",
                  isCurrent && "border-primary bg-primary text-primary-foreground",
                  done &&
                    "border-success-border bg-success-surface text-success-surface-foreground",
                  !isCurrent && !done && "border-border text-muted-foreground bg-card",
                )}
              >
                {done ? <Icon name="check" className="size-3.5" /> : String(position + 1)}
              </span>
              <span
                aria-current={isCurrent ? "step" : undefined}
                className={cn(
                  "text-body-sm sr-only lg:not-sr-only",
                  isCurrent ? "text-foreground font-semibold" : "text-muted-foreground",
                )}
              >
                {STEP_LABELS[step] ?? step}
                {done && <span className="sr-only"> (done)</span>}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
