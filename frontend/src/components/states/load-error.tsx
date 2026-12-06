"use client";

import { Button } from "@/components/ui/button";
import { ErrorState } from "./status-state";

/**
 * Region-level failure to load data, with a retry. Replaces bare error alerts on
 * employer and Super Admin screens, so every loading failure offers the same way
 * back. The message comes from the API error and never contains internal details.
 */
export function LoadError({
  title,
  message,
  onRetry,
  headingLevel = 2,
}: {
  readonly title: string;
  readonly message: string;
  readonly onRetry?: () => void;
  readonly headingLevel?: 1 | 2 | 3;
}) {
  return (
    <div role="alert">
      <ErrorState
        headingLevel={headingLevel}
        title={title}
        description={message}
        action={
          onRetry && (
            <Button variant="outline" leadingIcon="refresh" onClick={onRetry}>
              Try again
            </Button>
          )
        }
      />
    </div>
  );
}
