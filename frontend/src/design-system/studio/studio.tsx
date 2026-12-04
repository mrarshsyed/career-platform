"use client";

import { useState } from "react";
import { STUDIO_BUILD_MARKER } from "@/config/studio";
import { Logo } from "../brand/logo";
import { ThemeSwitcher } from "../theme/theme-switcher";
import { useTheme } from "../theme/use-theme";
import {
  densities,
  densityScales,
  experiences,
  type Density,
  type Experience,
  type MotionPreference,
} from "../tokens/experience";
import { locales, type LocaleCode } from "../tokens/typography";
import {
  AiSection,
  DensitySection,
  DirectionSection,
  MotionSection,
  TypographySection,
} from "./experience-sections";
import { BrandSection, ColorSection, LayersSection, ShapeSection } from "./foundations";
import { RadioGroup } from "./radio-group";

type DensityChoice = Density | "auto";

/**
 * Design System Studio (D-018). Internal, development builds only.
 * The theme control is global; the other controls apply to the preview region.
 */
export function DesignSystemStudio({ siteUrl }: { siteUrl: string }) {
  const [experience, setExperience] = useState<Experience>("candidate");
  const [densityChoice, setDensityChoice] = useState<DensityChoice>("auto");
  const [locale, setLocale] = useState<LocaleCode>("en");
  const [motion, setMotion] = useState<MotionPreference>("system");
  const { theme } = useTheme();

  const density = densityChoice === "auto" ? experiences[experience].density : densityChoice;
  const dir = locales[locale].dir;

  return (
    <div className="bg-background text-foreground min-h-screen" data-studio={STUDIO_BUILD_MARKER}>
      <header className="border-border bg-card border-b">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Logo />
            <p className="border-warning-border bg-warning-surface text-warning-surface-foreground text-label-md rounded-full border px-3 py-1">
              Internal · development builds only
            </p>
          </div>
          <h1 className="text-h1">Design System Studio</h1>
          <p className="text-body-sm text-muted-foreground max-w-3xl">
            Interactive previews of the Milestone 1.3 foundations: brand, tokens, themes,
            typography, density, motion, direction and the AI visual language. Not a product screen.
            The brand identity is a temporary placeholder.
          </p>
        </div>
      </header>

      <section
        aria-label="Preview controls"
        className="border-border bg-card/95 z-10 border-b backdrop-blur lg:sticky lg:top-0"
        data-testid="studio-controls"
      >
        <div className="mx-auto flex max-w-7xl flex-wrap gap-x-8 gap-y-4 px-4 py-4 sm:px-6">
          <ThemeSwitcher legend="Theme (whole page)" />
          <RadioGroup
            legend="Experience"
            testId="control-experience"
            value={experience}
            onChange={setExperience}
            options={(Object.keys(experiences) as Experience[]).map((value) => ({
              value,
              label: experiences[value].label,
            }))}
          />
          <RadioGroup
            legend="Density"
            testId="control-density"
            value={densityChoice}
            onChange={setDensityChoice}
            options={[
              { value: "auto", label: "Experience default" },
              ...densities.map((value) => ({ value, label: densityScales[value].label })),
            ]}
          />
          <RadioGroup
            legend="Language and direction"
            testId="control-locale"
            value={locale}
            onChange={setLocale}
            options={(Object.keys(locales) as LocaleCode[]).map((value) => ({
              value,
              label: `${locales[value].label} (${locales[value].dir.toUpperCase()})`,
            }))}
          />
          <RadioGroup
            legend="Motion"
            testId="control-motion"
            value={motion}
            onChange={setMotion}
            options={[
              { value: "system", label: "System" },
              { value: "reduce", label: "Reduce" },
            ]}
          />
        </div>
      </section>

      <main
        className="mx-auto flex max-w-7xl flex-col gap-12 px-4 py-8 sm:px-6"
        data-testid="studio-preview"
        data-experience={experience}
        data-motion={motion}
        dir={dir}
        {...(densityChoice === "auto" ? {} : { "data-density": densityChoice })}
      >
        <p className="text-body-sm text-muted-foreground" data-testid="preview-state">
          Theme: {theme ?? "loading"} · Experience: {experiences[experience].label} · Density:{" "}
          {densityScales[density].label} · Direction: {dir.toUpperCase()} · Motion: {motion}
        </p>
        <BrandSection siteUrl={siteUrl} />
        <LayersSection />
        <ColorSection />
        <TypographySection locale={locale} />
        <DensitySection density={density} />
        <MotionSection reduceSetting={motion === "reduce"} rtl={dir === "rtl"} />
        <DirectionSection locale={locale} />
        <AiSection reduceSetting={motion === "reduce"} />
        <ShapeSection />
      </main>
    </div>
  );
}
