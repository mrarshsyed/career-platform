/** First focusable element of every layout (WCAG 2.4.1). */
export function SkipLink({ targetId = "main-content" }: { targetId?: string }) {
  return (
    <a
      href={`#${targetId}`}
      className="bg-primary text-primary-foreground text-label-lg sr-only z-[70] rounded-md px-4 py-2 focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
    >
      Skip to main content
    </a>
  );
}
