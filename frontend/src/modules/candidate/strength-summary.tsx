import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import type { Strength } from "./api";
import { BAND_LABELS, strengthBand, strengthLabel } from "./strength";

/**
 * Profile strength: a completeness measure only, never a hiring probability
 * (docs/package-3/ONBOARDING.md). Shows the score, the band in text, and the
 * required items still missing.
 */
export function StrengthSummary({
  strength,
  stepHref,
  headingLevel = 2,
}: {
  strength: Strength;
  /** Link for an item's onboarding step, if items should link somewhere. */
  stepHref?: (step: string) => string;
  headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const band = strengthBand(strength.score);
  const missing = strength.required.filter((item) => !item.met);
  const recommended = strength.recommended.filter((item) => !item.met);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Heading className="text-h4 text-foreground">Profile strength</Heading>
        <Badge tone={band === "complete" ? "success" : band === "strong" ? "info" : "neutral"}>
          {BAND_LABELS[band]}
        </Badge>
      </div>
      <div className="flex items-center gap-3">
        <progress
          className="accent-(--color-primary) h-2 w-full"
          max={100}
          value={strength.score}
          aria-label="Profile strength"
          aria-valuetext={`${String(strength.score)} out of 100`}
        />
        <span className="text-label-lg text-foreground tabular-nums">{strength.score}%</span>
      </div>
      <p className="text-body-sm text-muted-foreground">
        Based on how complete your profile is. It is not a prediction of hiring outcomes.
      </p>
      {missing.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-label-lg text-foreground">Needed to complete your profile</p>
          <ul className="text-body-md flex flex-col gap-1" aria-label="Needed to complete">
            {missing.map((item) => (
              <li key={item.key}>
                {stepHref ? (
                  <Link
                    className="text-link underline-offset-4 hover:underline"
                    href={stepHref(item.step)}
                  >
                    {strengthLabel(item.key)}
                  </Link>
                ) : (
                  strengthLabel(item.key)
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="text-body-md text-foreground">Every required detail is in place.</p>
      )}
      {recommended.length > 0 && (
        <details className="text-body-md">
          <summary className="text-label-lg text-foreground cursor-pointer">
            Recommended ({recommended.length})
          </summary>
          <ul className="mt-2 flex flex-col gap-1">
            {recommended.map((item) => (
              <li key={item.key}>{strengthLabel(item.key)}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
