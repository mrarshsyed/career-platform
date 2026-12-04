import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

/** Centered card used by every authentication page. */
export function AuthCard({
  title,
  description,
  children,
  footer,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-12 sm:py-16">
      <Card className="flex flex-col gap-6 p-6 sm:p-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-h3 text-foreground">{title}</h1>
          {description && <p className="text-body-md text-muted-foreground">{description}</p>}
        </div>
        {children}
      </Card>
      {footer && <div className="text-body-sm text-muted-foreground text-center">{footer}</div>}
    </div>
  );
}
