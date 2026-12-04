import type { ReactNode } from "react";

export function Section({
  id,
  title,
  decision,
  intro,
  children,
}: {
  id: string;
  title: string;
  decision: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={`${id}-title`}
      className="flex flex-col gap-5"
      data-testid={`section-${id}`}
    >
      <header className="border-border flex flex-col gap-1 border-b pb-3">
        <p className="text-label-md text-subtle-foreground font-mono">{decision}</p>
        <h2 id={`${id}-title`} className="text-h2 text-foreground">
          {title}
        </h2>
        <p className="text-body-sm text-muted-foreground max-w-3xl">{intro}</p>
      </header>
      {children}
    </section>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`bg-(--card-background) text-(--card-foreground) border-(--card-border) rounded-(--card-radius) p-(--card-padding) shadow-(--card-shadow) border ${className}`}
    >
      {children}
    </div>
  );
}

export function Code({ children }: { children: ReactNode }) {
  return (
    <code
      dir="ltr"
      className="text-code-md bg-muted text-foreground rounded-xs px-1 py-0.5 break-all"
    >
      {children}
    </code>
  );
}
