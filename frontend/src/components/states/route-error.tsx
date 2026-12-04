"use client";

import { Button } from "../ui/button";
import { ErrorState } from "./status-state";

/**
 * Body of `error.tsx` route boundaries. Shows a generic message only: error
 * details are never rendered, because they can contain internal information.
 * The digest is a server-side log correlation id, safe to show.
 */
export function RouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      headingLevel={1}
      title="Something went wrong"
      description="This page could not be displayed. Try again; if the problem continues, come back later."
      action={<Button onClick={reset}>Try again</Button>}
    >
      {error.digest && (
        <p className="text-body-xs text-subtle-foreground">
          Reference:{" "}
          <span dir="ltr" className="font-mono">
            {error.digest}
          </span>
        </p>
      )}
    </ErrorState>
  );
}
