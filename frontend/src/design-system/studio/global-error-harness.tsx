"use client";

import { useState } from "react";
import { GlobalErrorView } from "@/components/states/global-error-view";

/**
 * Controlled harness for the global error fallback (development builds only). A real
 * root-layout failure cannot be triggered on demand, so the studio renders the same view
 * and counts retry requests in a data attribute for browser tests and screenshots.
 */
export function GlobalErrorHarness() {
  const [retries, setRetries] = useState(0);
  return (
    <div data-testid="global-error-harness" data-retry-count={retries}>
      <GlobalErrorView
        onRetry={() => {
          setRetries((count) => count + 1);
        }}
      />
    </div>
  );
}
