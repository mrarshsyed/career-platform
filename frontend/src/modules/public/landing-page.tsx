import { Icon } from "@/components/icons/icons";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { brand } from "@/config/brand";
import { cn } from "@/lib/cn";
import { capabilities, howItWorks, journey } from "./landing-content";

/**
 * Public landing page (Package 1). Server component, statically rendered.
 * Layout, hierarchy and brand accents follow the reference; motion-library
 * entrance animations are not reproduced (no dependency approved).
 */
export function LandingPage() {
  return (
    <>
      <Hero />
      <Capabilities />
      <HowItWorks />
      <Availability />
    </>
  );
}

function GradientTile({
  icon,
  gradient,
  size = "md",
}: {
  icon: Parameters<typeof Icon>[0]["name"];
  gradient: string;
  size?: "md" | "lg";
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center bg-linear-to-br text-white shadow-md",
        gradient,
        size === "lg" ? "size-20 rounded-2xl shadow-xl" : "size-10 rounded-xl",
      )}
    >
      <Icon name={icon} className={size === "lg" ? "size-9" : "size-5"} />
    </span>
  );
}

function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="from-background via-primary-50/50 to-secondary-50/30 dark:via-primary-950/40 dark:to-secondary-950/30 relative overflow-hidden bg-linear-to-br"
    >
      <div
        aria-hidden="true"
        className="bg-primary-200/30 dark:bg-primary-800/20 pointer-events-none absolute top-24 -start-32 size-96 rounded-full blur-3xl"
      />
      <div
        aria-hidden="true"
        className="bg-secondary-200/30 dark:bg-secondary-800/20 pointer-events-none absolute -end-32 bottom-16 size-96 rounded-full blur-3xl"
      />
      <div className="relative mx-auto flex max-w-5xl flex-col items-center px-6 py-20 text-center sm:py-28">
        <span className="text-label-sm bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-200 mb-6 inline-flex items-center gap-2 rounded-full px-3 py-1.5">
          <Icon name="sparkles" className="size-3.5" />
          AI-powered career intelligence
        </span>
        <h1 id="hero-title" className="text-display-lg text-foreground mb-6 font-bold">
          Your career deserves{" "}
          <span className="from-primary-600 via-secondary-600 to-ai-600 dark:from-primary-300 dark:via-secondary-300 dark:to-ai-300 bg-linear-to-r bg-clip-text text-transparent">
            its own intelligence.
          </span>
        </h1>
        <p className="text-body-xl text-muted-foreground mb-8 max-w-2xl">
          Understand your strengths, discover opportunities that fit you, see what is holding you
          back, and move your career forward.
        </p>
        <div className="mb-14 flex flex-col items-center gap-3 sm:flex-row">
          <a
            href="#how-it-works"
            className={buttonClasses({ size: "lg", className: "rounded-xl" })}
          >
            See how it will work
            <Icon name="arrow-right" className="size-4" />
          </a>
          <Badge tone="warning">In development · not yet open for registration</Badge>
        </div>
        <ol
          aria-label="Your career journey"
          className="flex flex-wrap items-start justify-center gap-3"
        >
          {journey.map((step, index) => (
            <li key={step.label} className="flex items-center gap-3">
              <span className="flex flex-col items-center gap-1.5">
                <GradientTile icon={step.icon} gradient={step.gradient} />
                <span className="text-label-sm text-muted-foreground whitespace-nowrap">
                  {step.label}
                </span>
              </span>
              {index < journey.length - 1 && (
                <Icon name="chevron-right" className="text-subtle-foreground mb-5 size-4" />
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function SectionIntro({
  id,
  eyebrow,
  title,
  description,
}: {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <div className="mx-auto mb-14 flex max-w-2xl flex-col items-center gap-3 text-center">
      <p className="text-label-lg text-primary-600 dark:text-primary-300">{eyebrow}</p>
      <h2 id={id} className="text-h1 text-foreground font-bold">
        {title}
      </h2>
      <p className="text-body-md text-muted-foreground">{description}</p>
    </div>
  );
}

function Capabilities() {
  return (
    <section
      id="capabilities"
      aria-labelledby="capabilities-title"
      className="bg-background scroll-mt-16 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-6">
        <SectionIntro
          id="capabilities-title"
          eyebrow="What we are building"
          title="One place for your whole career"
          description="These capabilities are being built now. Each one will be released only once it works with real data."
        />
        <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {capabilities.map((capability) => (
            <li
              key={capability.title}
              className="border-border bg-card hover:border-primary-200 dark:hover:border-primary-800 rounded-2xl border p-6 transition-shadow duration-(--motion-hover-duration) ease-(--motion-hover-easing) hover:shadow-lg"
            >
              <GradientTile icon={capability.icon} gradient={capability.gradient} />
              <div className="mt-4 mb-2 flex flex-wrap items-center gap-2">
                <h3 className="text-h5 text-foreground">{capability.title}</h3>
                <Badge tone="outline">Planned</Badge>
              </div>
              <p className="text-body-sm text-muted-foreground">{capability.description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-title"
      className="bg-neutral-50 dark:bg-card scroll-mt-16 py-20 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-6">
        <SectionIntro
          id="how-title"
          eyebrow="Simple and transparent"
          title="How it will work"
          description="Three steps from first visit to a clear plan. You stay in control of your data at every step."
        />
        <ol className="relative grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
          <li
            aria-hidden="true"
            className="from-primary-200 via-secondary-200 to-ai-200 dark:from-primary-800 dark:via-secondary-800 dark:to-ai-800 absolute inset-x-[16%] top-10 hidden h-px bg-linear-to-r md:block"
          />
          {howItWorks.map((step) => (
            <li key={step.number} className="relative flex flex-col items-center text-center">
              <span className="relative mb-6">
                <GradientTile icon={step.icon} gradient={step.gradient} size="lg" />
                <span className="bg-foreground text-background text-label-sm absolute -end-2 -top-2 inline-flex size-7 items-center justify-center rounded-full font-bold">
                  <span className="sr-only">Step </span>
                  {step.number}
                </span>
              </span>
              <h3 className="text-h4 text-foreground mb-3">{step.title}</h3>
              <p className="text-body-sm text-muted-foreground max-w-xs">{step.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Availability() {
  return (
    <section
      id="availability"
      aria-labelledby="availability-title"
      data-theme="dark"
      className="to-primary-950 relative scroll-mt-16 overflow-hidden bg-linear-to-br from-neutral-900 py-20 sm:py-24"
    >
      <div
        aria-hidden="true"
        className="bg-primary-500/10 pointer-events-none absolute top-0 start-0 size-96 rounded-full blur-3xl"
      />
      <div
        aria-hidden="true"
        className="bg-secondary-500/10 pointer-events-none absolute end-0 bottom-0 size-96 rounded-full blur-3xl"
      />
      <div className="relative mx-auto flex max-w-3xl flex-col items-center px-6 text-center">
        <span className="text-label-sm text-foreground/80 mb-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5">
          <Icon name="info" className="size-3.5" />
          Availability
        </span>
        <h2 id="availability-title" className="text-display-sm text-foreground mb-6 font-bold">
          Your career clarity{" "}
          <span className="from-primary-300 to-secondary-300 bg-linear-to-r bg-clip-text text-transparent">
            starts soon.
          </span>
        </h2>
        <p className="text-body-lg text-muted-foreground">
          {brand.name} is in development and registration is not open yet. Accounts, career profiles
          and job matching will be released only when they work with real, verified data.
        </p>
      </div>
    </section>
  );
}
