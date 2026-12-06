/**
 * How a job's stated conditions compare with the candidate's saved profile
 * (Package 5B, `comparison-v1`). Each aspect shows its own outcome, the job's value and
 * the profile facts used. There is deliberately no overall score, rank or likelihood:
 * the backend computes none, and nothing is inferred from the job description.
 */
import Link from "next/link";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { EMPLOYMENT_TYPE_LABEL, WORKPLACE_TYPE_LABEL } from "@/lib/jobs/labels";
import type { Comparison, ComparisonAspect, FactValue } from "./jobs-api";

export const ASPECT_LABEL: Record<string, string> = {
  employment_type: "Employment type",
  workplace_type: "Work arrangement",
  location: "Location",
  salary: "Salary",
  title: "Job title",
  requirements: "Skills and experience requirements",
};

const OUTCOME: Record<string, { label: string; tone: BadgeTone }> = {
  matches_preference: { label: "Fits your preference", tone: "success" },
  among_your_targets: { label: "Fits your target roles", tone: "success" },
  in_preferred_locations: { label: "In your preferred locations", tone: "success" },
  same_country: { label: "In your country", tone: "success" },
  remote_eligibility_unspecified: { label: "Remote: eligible locations not stated", tone: "info" },
  meets_expectation: { label: "Meets your expectation", tone: "success" },
  differs_from_preference: { label: "Differs from your preference", tone: "warning" },
  not_among_your_targets: { label: "Not one of your target roles", tone: "warning" },
  different_country: { label: "Different country", tone: "warning" },
  below_expectation: { label: "Below your expectation", tone: "warning" },
  no_preference_saved: { label: "Nothing saved to compare", tone: "neutral" },
  no_location_saved: { label: "Nothing saved to compare", tone: "neutral" },
  no_expectation_saved: { label: "Nothing saved to compare", tone: "neutral" },
  no_targets_saved: { label: "Nothing saved to compare", tone: "neutral" },
  not_comparable: { label: "Cannot be compared", tone: "outline" },
  not_stated: { label: "Not stated by the employer", tone: "outline" },
};

export function outcomeFor(status: string): { label: string; tone: BadgeTone } {
  return OUTCOME[status] ?? { label: status, tone: "outline" };
}

const CODE_LABEL: Record<string, string> = { ...EMPLOYMENT_TYPE_LABEL, ...WORKPLACE_TYPE_LABEL };

export function formatFact(value: FactValue): string {
  if (value === null || value === "") return "Not saved";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) {
    return value.length ? value.map((v: string) => CODE_LABEL[v] ?? v).join(", ") : "Not saved";
  }
  return typeof value === "string" ? (CODE_LABEL[value] ?? value) : String(value);
}

function Aspect({ aspect }: { readonly aspect: ComparisonAspect }) {
  const outcome = outcomeFor(aspect.status);
  return (
    <li className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-label-lg">{ASPECT_LABEL[aspect.aspect] ?? aspect.aspect}</span>
        <Badge tone={outcome.tone}>{outcome.label}</Badge>
      </div>
      <p className="text-body-sm">{aspect.text}</p>
      {aspect.facts.length > 0 && (
        <dl className="text-body-sm text-muted-foreground grid grid-cols-[auto_1fr] gap-x-3">
          {aspect.facts.map((fact) => (
            <div key={fact.field} className="contents">
              <dt>{fact.label}</dt>
              <dd>{formatFact(fact.value)}</dd>
            </div>
          ))}
        </dl>
      )}
    </li>
  );
}

/** Full comparison: every aspect, then what is missing from the profile. */
export function JobComparison({ comparison }: { readonly comparison: Comparison }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-body-sm text-muted-foreground">
        Each condition the employer stated, compared with what you saved in your profile. There is
        no overall score: decide for yourself what matters.
      </p>
      <ul className="flex flex-col gap-4" aria-label="Comparison with your profile">
        {comparison.aspects.map((aspect) => (
          <Aspect key={aspect.aspect} aspect={aspect} />
        ))}
      </ul>
      <MissingInformation comparison={comparison} />
    </div>
  );
}

export function MissingInformation({ comparison }: { readonly comparison: Comparison }) {
  if (comparison.missing_information.length === 0) return null;
  return (
    <div className="flex flex-col gap-1">
      <h3 className="text-label-lg">Missing from your profile</h3>
      <ul className="text-body-sm list-disc ps-5">
        {comparison.missing_information.map((item) => (
          <li key={item.field}>
            {item.text}{" "}
            <Link href={item.href} className="underline underline-offset-4">
              Update your profile
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Compact form for list rows: one chip per compared aspect, no aggregate. Aspects with
 * nothing saved to compare are named together on one line, so the card stays short.
 */
export function ComparisonSummary({ comparison }: { readonly comparison: Comparison }) {
  const compared = comparison.aspects.filter((a) => a.aspect !== "requirements");
  const shown = compared.filter((a) => outcomeFor(a.status).tone !== "neutral");
  const unsaved = compared.filter((a) => outcomeFor(a.status).tone === "neutral");
  return (
    <div className="flex flex-col gap-2">
      {shown.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Compared with your profile">
          {shown.map((aspect) => {
            const outcome = outcomeFor(aspect.status);
            return (
              <li key={aspect.aspect}>
                <Badge tone={outcome.tone}>
                  <span className="sr-only">{ASPECT_LABEL[aspect.aspect] ?? aspect.aspect}: </span>
                  {outcome.label}
                </Badge>
              </li>
            );
          })}
        </ul>
      )}
      {unsaved.length > 0 && (
        <p className="text-body-xs text-muted-foreground">
          Nothing saved to compare:{" "}
          {unsaved.map((a) => (ASPECT_LABEL[a.aspect] ?? a.aspect).toLowerCase()).join(", ")}.
        </p>
      )}
    </div>
  );
}
