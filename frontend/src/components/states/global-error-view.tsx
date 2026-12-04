"use client";

import { buttonClasses, Button } from "@/components/ui/button";
import { Logo } from "@/design-system/brand/logo";
import { globalErrorContent } from "@/modules/public/not-found-content";
import { ErrorState } from "./status-state";

/**
 * Body of the global error fallback (`app/global-error.tsx`). It renders when the root
 * layout itself fails, so it relies on nothing the layout provides: no theme controller,
 * router context or toast provider. "Back to home" is a plain anchor, so it performs a full
 * page load instead of depending on a client router that may be broken. The error object
 * is never rendered: messages and digests can carry internal details.
 */
export function GlobalErrorView({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="bg-background text-foreground flex min-h-dvh flex-col items-center justify-center gap-8 px-4 py-16">
      <header>
        <Logo variant="full" />
      </header>
      <main className="w-full max-w-xl">
        <ErrorState
          headingLevel={1}
          title={globalErrorContent.title}
          description={globalErrorContent.description}
          action={
            <>
              <Button onClick={onRetry}>{globalErrorContent.retryAction}</Button>
              {/* A full page load on purpose: the client router may be what failed. */}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- see above */}
              <a href="/" className={buttonClasses({ variant: "outline" })}>
                {globalErrorContent.homeAction}
              </a>
            </>
          }
        />
      </main>
    </div>
  );
}
