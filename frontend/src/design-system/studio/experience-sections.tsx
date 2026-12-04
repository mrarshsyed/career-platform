"use client";

import { useState } from "react";
import { usePrefersReducedMotion } from "../motion/use-reduced-motion";
import {
  aiStateStyles,
  aiStates,
  densityScales,
  motionContexts,
  type Density,
  type MotionContextName,
} from "../tokens/experience";
import { duration, easing } from "../tokens/primitives";
import { locales, typeScale, type LocaleCode } from "../tokens/typography";
import { AiStateIcon } from "./icons";
import { Card, Code, Section } from "./section";

/** Typography specimens. Arabic sample text only demonstrates the font; it is not a translation. */
const samples: Record<LocaleCode, { heading: string; body: string }> = {
  en: {
    heading: "Career intelligence, explained",
    body: "Typography sample: clear hierarchy for long reading, dense data and interface labels.",
  },
  ar: {
    heading: "نموذج للخط العربي",
    body: "هذا نص تجريبي لعرض الخط العربي والاتجاه من اليمين إلى اليسار في الواجهة.",
  },
};

const scaleGroups = [
  ["Display (fluid)", ["display-xl", "display-lg", "display-md", "display-sm"]],
  ["Headings", ["h1", "h2", "h3", "h4", "h5", "h6"]],
  ["Body", ["body-xl", "body-lg", "body-md", "body-sm", "body-xs"]],
  ["Labels", ["label-lg", "label-md", "label-sm"]],
  ["Code and data", ["code-lg", "code-md", "code-sm"]],
] as const;

function typeStyle(name: keyof typeof typeScale) {
  const style = typeScale[name];
  return {
    fontSize: `var(--text-${name})`,
    lineHeight: `var(--text-${name}--line-height)`,
    fontWeight: `var(--text-${name}--font-weight)`,
    ...("letterSpacing" in style ? { letterSpacing: `var(--text-${name}--letter-spacing)` } : {}),
    ...("family" in style ? { fontFamily: "var(--font-mono)" } : {}),
  };
}

export function TypographySection({ locale }: { locale: LocaleCode }) {
  const sample = samples[locale];
  const { dir } = locales[locale];
  return (
    <Section
      id="typography"
      title="Typography"
      decision="D-014 · tokens/typography.ts · src/fonts"
      intro="Inter (Latin), Noto Sans Arabic and JetBrains Mono, self-hosted. Display sizes are fluid. Each language selects its own font stack and line height."
    >
      <Card className="grid gap-4 md:grid-cols-2">
        {(Object.keys(locales) as LocaleCode[]).map((code) => (
          <div
            key={code}
            lang={code}
            dir={locales[code].dir}
            className="flex flex-col gap-2"
            data-testid={`specimen-${code}`}
          >
            <p className="text-label-md text-subtle-foreground" lang="en" dir="ltr">
              {locales[code].label} · {locales[code].dir.toUpperCase()}
            </p>
            <p style={typeStyle("h2")}>{samples[code].heading}</p>
            <p className="text-body-md text-muted-foreground">{samples[code].body}</p>
          </div>
        ))}
      </Card>
      <Card className="flex flex-col gap-5">
        <div lang={locale} dir={dir} data-testid="type-scale" className="flex flex-col gap-5">
          {scaleGroups.map(([group, names]) => (
            <div key={group} className="flex flex-col gap-2">
              <p className="text-label-lg text-muted-foreground" lang="en">
                {group}
              </p>
              {names.map((name) => (
                <div key={name} className="flex flex-col gap-0.5 overflow-hidden">
                  <p className="text-code-sm text-subtle-foreground" lang="en" dir="ltr">
                    text-{name}
                  </p>
                  <p style={typeStyle(name)} className="break-words">
                    {name.startsWith("display") || name.startsWith("h")
                      ? sample.heading
                      : sample.body}
                  </p>
                </div>
              ))}
            </div>
          ))}
        </div>
      </Card>
    </Section>
  );
}

export function DensitySection({ density }: { density: Density }) {
  const scale = densityScales[density];
  return (
    <Section
      id="density"
      title="Density"
      decision="D-015 · tokens/experience.ts"
      intro="Comfortable for candidates, standard for employers, compact for Super Admin. Controls never shrink below the minimum target size: 24 px for fine pointers and 44 px on touch screens."
    >
      <Card className="flex flex-col gap-(--density-gap)">
        <p className="text-body-sm text-muted-foreground" data-testid="density-summary">
          {scale.label}: {scale.description}
        </p>
        <div className="flex flex-wrap items-end gap-(--density-gap)">
          <label className="text-label-lg flex flex-col gap-1">
            Example field
            <input
              data-testid="density-control"
              type="text"
              defaultValue="Example value"
              className="border-(--control-border) bg-background text-foreground h-(--control-height) rounded-(--control-radius) px-(--control-padding-x) text-(length:--control-font-size) border"
            />
          </label>
          <button
            type="button"
            className="bg-(--button-primary-background) hover:bg-(--button-primary-background-hover) text-(--button-primary-foreground) h-(--control-height) rounded-(--control-radius) px-(--control-padding-x) text-(length:--control-font-size) font-medium transition-colors duration-(--motion-hover-duration) ease-(--motion-hover-easing)"
          >
            Example action
          </button>
        </div>
        <table className="text-(length:--control-font-size) w-full">
          <caption className="sr-only">Example rows at the current density</caption>
          <thead>
            <tr className="border-border text-muted-foreground border-b">
              <th scope="col" className="h-(--density-row-height) text-start font-medium">
                Token
              </th>
              <th scope="col" className="h-(--density-row-height) text-start font-medium">
                Value
              </th>
            </tr>
          </thead>
          <tbody>
            {(
              [
                ["--density-control-height", scale.controlHeight],
                ["--density-gap", scale.gap],
                ["--density-card-padding", scale.cardPadding],
                ["--density-row-height", scale.rowHeight],
              ] as const
            ).map(([token, value]) => (
              <tr
                key={token}
                className="border-border h-(--density-row-height) border-b last:border-0"
                data-testid="density-row"
              >
                <td>
                  <Code>{token}</Code>
                </td>
                <td>{value}rem</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </Section>
  );
}

function MotionDemo({
  name,
  reduced,
  rtl,
}: {
  name: MotionContextName;
  reduced: boolean;
  rtl: boolean;
}) {
  const [moved, setMoved] = useState(false);
  const context = motionContexts[name];
  const offset = `calc(${rtl ? "-1 * " : ""}(100cqw - 1.5rem))`;
  return (
    <li className="border-border flex flex-col gap-2 border-b pb-3 last:border-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-label-lg">{context.label}</p>
        <p className="text-code-sm text-muted-foreground" dir="ltr">
          {reduced ? 0 : duration[context.duration]}ms · {easing[context.easing]}
        </p>
      </div>
      <p className="text-body-sm text-muted-foreground">{context.guidance}</p>
      {name !== "ai-processing" && (
        <div className="flex items-center gap-3">
          <button
            type="button"
            aria-pressed={moved}
            onClick={() => {
              setMoved((value) => !value);
            }}
            className="border-input text-label-lg min-h-(--target-min) rounded-md border px-3"
          >
            Play <span className="sr-only">{context.label}</span>
          </button>
          <div className="bg-muted @container h-6 flex-1 rounded-full">
            <span
              aria-hidden="true"
              className="bg-primary block size-6 rounded-full"
              style={{
                transform: moved ? `translateX(${offset})` : "none",
                transitionProperty: "transform",
                transitionDuration: `var(--motion-${name}-duration)`,
                transitionTimingFunction: `var(--motion-${name}-easing)`,
              }}
            />
          </div>
        </div>
      )}
    </li>
  );
}

export function MotionSection({ reduceSetting, rtl }: { reduceSetting: boolean; rtl: boolean }) {
  const systemReduced = usePrefersReducedMotion();
  const reduced = reduceSetting || systemReduced;
  return (
    <Section
      id="motion"
      title="Motion"
      decision="D-016 · tokens/experience.ts"
      intro="Durations and easing by context. Only transform and opacity are animated. With reduced motion, durations become 0 ms and looping indicators become static labels."
    >
      <Card className="flex flex-col gap-3">
        <p className="text-body-sm" data-testid="motion-status">
          {reduced
            ? "Reduced motion is active: transitions complete instantly."
            : "Full motion: transitions use the context durations below."}
        </p>
        <ul className="flex flex-col gap-3">
          {(Object.keys(motionContexts) as MotionContextName[]).map((name) => (
            <MotionDemo key={name} name={name} reduced={reduced} rtl={rtl} />
          ))}
        </ul>
      </Card>
    </Section>
  );
}

export function DirectionSection({ locale }: { locale: LocaleCode }) {
  const { dir } = locales[locale];
  return (
    <Section
      id="direction"
      title="Direction (RTL and LTR)"
      decision="D-014"
      intro="Layouts use logical properties (start and end) so they mirror automatically. Directional icons mirror; numbers, code and URLs stay left-to-right."
    >
      <Card className="flex flex-col gap-4">
        <div
          className="border-border flex items-center gap-3 rounded-md border p-3"
          data-testid="direction-row"
        >
          <span
            aria-hidden="true"
            className="bg-primary size-8 shrink-0 rounded-md"
            data-testid="direction-start"
          />
          <span className="text-body-sm flex-1">
            Start-aligned item. Current direction: <strong>{dir.toUpperCase()}</strong>
          </span>
          <span aria-hidden="true" className="text-muted-foreground rtl:-scale-x-100">
            →
          </span>
        </div>
        <div>
          <p className="text-label-md mb-1" id="direction-progress-label">
            Progress fills from the start edge
          </p>
          <div
            role="progressbar"
            aria-labelledby="direction-progress-label"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={60}
            className="bg-muted h-2 rounded-full"
          >
            <div className="bg-primary h-2 w-3/5 rounded-full" />
          </div>
        </div>
        <ul className="text-body-sm text-muted-foreground list-disc space-y-1 ps-5">
          <li>
            Use <Code>ms-* me-* ps-* pe-* start-* end-* text-start</Code>, not left or right
            utilities.
          </li>
          <li>
            Mirror directional icons with <Code>rtl:-scale-x-100</Code>.
          </li>
          <li>
            Isolate numbers, code and URLs: <span dir="ltr">+971 50 000 0000</span>.
          </li>
        </ul>
      </Card>
    </Section>
  );
}

export function AiSection({ reduceSetting }: { reduceSetting: boolean }) {
  const systemReduced = usePrefersReducedMotion();
  const reduced = reduceSetting || systemReduced;
  return (
    <Section
      id="ai"
      title="AI visual language"
      decision="D-017 · tokens/experience.ts"
      intro="Visual states for provenance and certainty. Each state combines a text label, an icon, a border style and color. Specimens only: no AI runs here and no confidence values are shown."
    >
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {aiStates.map((state) => {
          const style = aiStateStyles[state];
          return (
            <li
              key={state}
              data-ai-state={state}
              className="rounded-(--card-radius) flex flex-col gap-2 border-2 p-4"
              style={{
                backgroundColor: `var(--ai-${state}-surface)`,
                borderColor: `var(--ai-${state}-border)`,
                borderStyle: style.borderStyle,
                color: `var(--ai-${state}-foreground)`,
              }}
            >
              <p className="text-label-lg flex items-center gap-2">
                <span style={{ color: `var(--ai-${state}-accent)` }} className="inline-flex">
                  <AiStateIcon state={state} />
                </span>
                {style.label}
              </p>
              <p className="text-body-sm">{style.meaning}</p>
              <p className="text-body-xs">{style.usage}</p>
              {state === "processing" &&
                (reduced ? (
                  <p className="text-label-md" data-testid="processing-static">
                    In progress
                  </p>
                ) : (
                  <div
                    aria-hidden="true"
                    className="h-1.5 overflow-hidden rounded-full bg-(--ai-processing-border)"
                  >
                    <div className="animate-ai-processing h-full w-1/3 rounded-full bg-(--ai-processing-accent)" />
                  </div>
                ))}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
