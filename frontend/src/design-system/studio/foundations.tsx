import { brand } from "@/config/brand";
import { Logo } from "../brand/logo";
import { contrastRatio } from "../tokens/contrast";
import { palettes, radius, resolveColor, shadow } from "../tokens/primitives";
import { contrastMinimum, contrastPairs, themes, type ThemeName } from "../tokens/semantic";
import { Card, Code, Section } from "./section";

export function BrandSection({ siteUrl }: { siteUrl: string }) {
  const rows: [string, string][] = [
    ["Status", brand.status === "temporary" ? "Temporary placeholder identity" : "Approved"],
    ["Name", brand.name],
    ["Short name", brand.shortName],
    ["Tagline", brand.tagline],
    ["Production domain", brand.domain.productionDomain ?? "Not decided"],
    ["Site URL (this build)", siteUrl],
    ["Default title", brand.seo.defaultTitle],
    ["Search indexing", brand.seo.allowIndexing ? "Allowed" : "Disabled"],
    ["Social image", brand.social.openGraphImage ?? "Not configured"],
    ["Email branding", "Prepared, not configured"],
  ];
  return (
    <Section
      id="brand"
      title="Brand"
      decision="D-012 · src/config/brand.ts"
      intro="All identity values come from one typed configuration. The name and monogram mark are temporary placeholders, not a logo."
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <h3 className="text-h5">Logo variants (placeholder)</h3>
          <div className="flex flex-wrap items-center gap-6">
            <Logo variant="full" />
            <Logo variant="mark" />
            <Logo variant="wordmark" />
          </div>
          <div className="text-foreground flex flex-wrap items-center gap-6">
            <Logo variant="full" tone="mono" />
            <Logo variant="mark" tone="mono" />
          </div>
        </Card>
        <Card>
          <h3 className="text-h5 mb-3">Configuration</h3>
          <dl className="text-body-sm grid grid-cols-[minmax(0,10rem)_minmax(0,1fr)] gap-x-4 gap-y-1.5">
            {rows.map(([term, value]) => (
              <div key={term} className="contents">
                <dt className="text-muted-foreground">{term}</dt>
                <dd className="text-foreground break-words">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
    </Section>
  );
}

const layers = [
  {
    layer: "Primitive",
    purpose: "Raw values: palettes, radius, shadow, durations, type scale.",
    token: "--color-primary-600",
    value: "#4f46e5",
  },
  {
    layer: "Semantic",
    purpose: "Roles that change per theme.",
    token: "--color-primary",
    value: "var(--color-primary-600)",
  },
  {
    layer: "Component",
    purpose: "Decisions shared by a component family.",
    token: "--button-primary-background",
    value: "var(--color-primary)",
  },
  {
    layer: "Experience",
    purpose: "Context: density, motion, AI states, experience.",
    token: "--density-control-height",
    value: "2.75rem · 2.5rem · 2rem",
  },
] as const;

export function LayersSection() {
  return (
    <Section
      id="layers"
      title="Token layers"
      decision="D-019 · src/design-system/tokens"
      intro="Tokens are defined once in TypeScript and generated into Tailwind CSS 4 theme variables. Components use semantic, component and experience tokens, never primitives."
    >
      <Card>
        <table className="text-body-sm w-full table-fixed text-start [overflow-wrap:anywhere]">
          <caption className="sr-only">Design token layers</caption>
          <thead>
            <tr className="border-border text-muted-foreground border-b">
              <th scope="col" className="py-2 pe-4 text-start font-medium">
                Layer
              </th>
              <th scope="col" className="py-2 pe-4 text-start font-medium">
                Purpose
              </th>
              <th scope="col" className="py-2 pe-4 text-start font-medium">
                Example token
              </th>
              <th scope="col" className="py-2 text-start font-medium">
                Value
              </th>
            </tr>
          </thead>
          <tbody>
            {layers.map((row) => (
              <tr key={row.layer} className="border-border border-b last:border-0">
                <th scope="row" className="py-2 pe-4 text-start font-semibold">
                  {row.layer}
                </th>
                <td className="text-muted-foreground py-2 pe-4">{row.purpose}</td>
                <td className="py-2 pe-4">
                  <Code>{row.token}</Code>
                </td>
                <td className="py-2">
                  <Code>{row.value}</Code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </Section>
  );
}

function ratioFor(theme: ThemeName, pair: (typeof contrastPairs)[number]) {
  const colors = themes[theme].colors;
  return contrastRatio(
    resolveColor(colors[pair.foreground]),
    resolveColor(colors[pair.background]),
  );
}

export function ColorSection() {
  return (
    <Section
      id="color"
      title="Color"
      decision="D-013 · D-019"
      intro="Primitive palettes from the reference, semantic roles per theme and the WCAG AA contrast of every required pair. Switch the theme to preview the semantic roles."
    >
      <Card className="flex flex-col gap-4">
        <h3 className="text-h5">Primitive palettes</h3>
        <div className="flex flex-col gap-3">
          {Object.entries(palettes).map(([name, scale]) => (
            <div key={name} className="flex flex-col gap-1.5">
              <p className="text-label-lg">{name}</p>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-2">
                {Object.entries(scale).map(([step, hex]) => (
                  <li key={step} className="flex flex-col gap-1">
                    <span
                      aria-hidden="true"
                      className="border-border h-8 rounded-sm border"
                      style={{ backgroundColor: `var(--color-${name}-${step})` }}
                    />
                    <span className="text-label-sm">{step}</span>
                    <span className="text-code-sm text-muted-foreground">{hex}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>

      <Card className="flex flex-col gap-3">
        <h3 className="text-h5">Semantic roles in the current theme</h3>
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-2">
          {Object.keys(themes.light.colors).map((role) => (
            <li key={role} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="border-border size-6 shrink-0 rounded-sm border"
                style={{ backgroundColor: `var(--color-${role})` }}
              />
              <span className="text-code-sm break-all">--color-{role}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <table
          className="text-body-sm w-full table-fixed [overflow-wrap:anywhere]"
          data-testid="contrast-table"
        >
          <caption className="text-h5 mb-3 text-start">
            WCAG AA contrast (computed from tokens)
          </caption>
          <thead>
            <tr className="border-border text-muted-foreground border-b">
              <th scope="col" className="py-2 pe-4 text-start font-medium">
                Foreground on background
              </th>
              <th scope="col" className="py-2 pe-4 text-start font-medium">
                Minimum
              </th>
              <th scope="col" className="py-2 pe-4 text-start font-medium">
                Light
              </th>
              <th scope="col" className="py-2 text-start font-medium">
                Dark
              </th>
            </tr>
          </thead>
          <tbody>
            {contrastPairs.map((pair) => {
              const min = contrastMinimum[pair.level];
              return (
                <tr
                  key={`${pair.foreground}/${pair.background}`}
                  className="border-border border-b last:border-0"
                >
                  <th scope="row" className="py-1.5 pe-4 text-start font-normal">
                    <Code>{pair.foreground}</Code> / <Code>{pair.background}</Code>
                  </th>
                  <td className="py-1.5 pe-4">{min.toFixed(1)}:1</td>
                  {(["light", "dark"] as const).map((theme) => {
                    const ratio = ratioFor(theme, pair);
                    return (
                      <td key={theme} className="py-1.5 pe-4">
                        {ratio.toFixed(2)}:1 {ratio >= min ? "Pass" : "Fail"}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </Section>
  );
}

export function ShapeSection() {
  return (
    <Section
      id="shape"
      title="Radius, elevation and spacing"
      decision="D-019 · primitives"
      intro="Reference radius and shadow scales. Spacing uses Tailwind's 4 px base unit, identical to the reference."
    >
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h3 className="text-h5 mb-3">Radius</h3>
          <ul className="flex flex-wrap gap-4">
            {Object.entries(radius).map(([name, value]) => (
              <li key={name} className="flex flex-col items-center gap-1">
                <span
                  aria-hidden="true"
                  className="bg-primary size-12"
                  style={{ borderRadius: `var(--radius-${name})` }}
                />
                <span className="text-label-sm">{name}</span>
                <span className="text-code-sm text-muted-foreground">{value}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h3 className="text-h5 mb-3">Elevation</h3>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] gap-4">
            {Object.keys(shadow).map((name) => (
              <li
                key={name}
                className="bg-card text-label-sm flex h-14 items-center justify-center rounded-md"
                style={{ boxShadow: `var(--shadow-${name})` }}
              >
                {name}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </Section>
  );
}
