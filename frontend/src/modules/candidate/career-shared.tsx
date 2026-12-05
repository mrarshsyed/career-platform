"use client";

/**
 * Shared pieces for Package 4 career intelligence: the evidence list behind every
 * statement, the fixture-data label (DEC-4-2) and the analysis loader.
 */
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { careerApi, type CareerAnalysis, type Fact } from "./career-api";
import { messageFor } from "./errors";

export const SOURCE_LABEL: Record<Fact["source"], string> = {
  manual: "Entered by you",
  cv_confirmed: "From your CV, confirmed by you",
  profile: "Your profile settings",
};

export const LEVEL_LABEL: Record<string, string> = {
  entry: "Entry level",
  early_career: "Early career",
  mid_level: "Mid-level",
  senior: "Senior",
  lead: "Lead or manager",
};

export function Evidence({
  refs,
  facts,
  label = "Based on",
}: {
  readonly refs: readonly string[];
  readonly facts: Readonly<Record<string, Fact>>;
  readonly label?: string;
}) {
  const items = [...new Set(refs)]
    .map((ref) => ({ ref, fact: facts[ref] }))
    .filter((item) => item.fact);
  if (items.length === 0) return null;
  return (
    <div className="text-body-sm text-muted-foreground">
      <span className="font-medium">{label}:</span>
      <ul className="mt-1 flex flex-col gap-0.5">
        {items.map(({ ref, fact }) => (
          <li key={ref}>
            <span className="text-foreground">{fact?.label}</span>
            {fact ? <span> · {SOURCE_LABEL[fact.source]}</span> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FixtureBadge() {
  return <Badge tone="warning">Test fixture data</Badge>;
}

export function FixtureNotice({ notice }: { readonly notice: string }) {
  return (
    <p className="flex flex-wrap items-center gap-2 text-body-sm text-muted-foreground">
      <FixtureBadge />
      <span>{notice}</span>
    </p>
  );
}

export type AnalysisState =
  | { readonly kind: "loading" }
  | { readonly kind: "error"; readonly message: string }
  | { readonly kind: "ready"; readonly data: CareerAnalysis };

/** Loads the analysis when the page opens. It is computed from the saved profile on
 *  every request, so a page opened after an edit always shows the current state. */
export function useCareerAnalysis(): AnalysisState {
  const [state, setState] = useState<AnalysisState>({ kind: "loading" });
  useEffect(() => {
    let active = true;
    careerApi
      .analysis()
      .then((data) => {
        if (active) setState({ kind: "ready", data });
      })
      .catch((caught: unknown) => {
        if (active) setState({ kind: "error", message: messageFor(caught) });
      });
    return () => {
      active = false;
    };
  }, []);
  return state;
}
