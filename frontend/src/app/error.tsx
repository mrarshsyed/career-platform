"use client";

import { RouteError } from "@/components/states/route-error";

/** Root error boundary for routes without their own (public website). */
export default function RootError(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main id="main-content" className="mx-auto max-w-3xl px-6 py-16">
      <RouteError {...props} />
    </main>
  );
}
