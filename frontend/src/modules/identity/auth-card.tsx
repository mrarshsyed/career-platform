import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons/icons";
import { Card } from "@/components/ui/card";

/**
 * Shared layout of every authentication page. Follows the reference's split layout
 * (design-reference `candidate/Auth.tsx`): the form on the left and a brand panel on
 * the right from the `lg` breakpoint; the form alone, in a card, on smaller screens.
 *
 * Deliberate deviation (docs/launch/FIGMA_PARITY.md): the reference panel shows
 * invented figures ("92% match", "Trusted by 12,000+ professionals"). The panel here
 * states only what the product does, so nothing on it can be read as a real metric.
 */
const PANEL_POINTS: readonly { icon: IconName; title: string; detail: string }[] = [
  {
    icon: "file-text",
    title: "Your profile, in your words",
    detail: "Upload a CV or enter your details. You review every extracted fact.",
  },
  {
    icon: "briefcase",
    title: "Jobs from verified employers",
    detail: "Each condition is compared with what you saved. No hidden scores.",
  },
  {
    icon: "shield",
    title: "You decide what is shared",
    detail: "Employers see only the snapshot you review and submit.",
  },
];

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
    <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-2 lg:items-stretch lg:gap-12 lg:py-16">
      <div className="mx-auto flex w-full max-w-md flex-col justify-center gap-6">
        <Card className="flex flex-col gap-6 p-6 sm:p-8 lg:border-transparent lg:bg-transparent lg:p-0 lg:shadow-none">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-h3 text-foreground">{title}</h1>
            {description && <p className="text-body-sm text-muted-foreground">{description}</p>}
          </div>
          {children}
        </Card>
        {footer && (
          <div className="text-body-sm text-muted-foreground text-center lg:text-start">
            {footer}
          </div>
        )}
      </div>
      <aside
        aria-label="About the platform"
        className="from-primary-700 via-secondary-800 to-primary-950 relative hidden overflow-hidden rounded-2xl bg-linear-to-br p-10 text-white lg:flex lg:flex-col lg:justify-center"
      >
        <p className="text-h3 max-w-sm text-white">
          Intelligence that moves{" "}
          <span className="from-primary-200 to-ai-200 bg-linear-to-r bg-clip-text text-transparent">
            your career
          </span>{" "}
          forward.
        </p>
        <ul className="mt-8 flex flex-col gap-3">
          {PANEL_POINTS.map((point) => (
            <li
              key={point.title}
              className="flex items-start gap-3 rounded-xl border border-white/15 bg-white/10 p-4"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/15">
                <Icon name={point.icon} className="size-4" />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="text-label-lg text-white">{point.title}</span>
                <span className="text-body-sm text-white/80">{point.detail}</span>
              </span>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
