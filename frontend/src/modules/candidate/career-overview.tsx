"use client";

/**
 * Career Home intelligence (Package 4): career-level estimate, strengths, missing
 * information and the first next steps, each with the facts that support it. Not a
 * score: Profile Strength (completeness) stays in the getting-started panel.
 */
import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton, Spinner } from "@/components/ui/loading";
import type { CareerAnalysis } from "./career-api";
import { Evidence, FixtureBadge, LEVEL_LABEL, useCareerAnalysis } from "./career-shared";

export const GROW_PATH = "/career/grow";
const HOME_ACTIONS = 3;

export function Insufficient({ children }: { readonly children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <Badge tone="outline" className="self-start">
        Insufficient information
      </Badge>
      <p className="text-body-sm text-muted-foreground">{children}</p>
    </div>
  );
}

export function CareerOverview() {
  const state = useCareerAnalysis();
  if (state.kind === "error")
    return (
      <Alert tone="error" title="Your career analysis could not be loaded">
        {state.message}
      </Alert>
    );
  if (state.kind === "loading")
    return (
      <Card aria-busy="true">
        <CardContent className="flex flex-col gap-3">
          <Spinner label="Loading your career analysis" />
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-4 w-2/3" />
        </CardContent>
      </Card>
    );
  return <OverviewContent data={state.data} />;
}

export function OverviewContent({ data }: { readonly data: CareerAnalysis }) {
  const { level, strengths, facts } = data;
  return (
    <section aria-labelledby="career-overview-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 id="career-overview-title" className="text-h3 text-foreground">
          Where you are now
        </h2>
        <p className="text-body-sm text-muted-foreground">
          Built only from the facts saved in your profile. It is not a score or a prediction of
          hiring; Profile Strength above measures how complete your profile is.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle as="h3">Career level estimate</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {level.status === "estimated" && level.label ? (
              <>
                <p className="text-h4 text-foreground">{level.label}</p>
                <ul className="flex list-disc flex-col gap-1 ps-5 text-body-sm text-foreground">
                  {level.basis.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
                <Evidence refs={level.evidence} facts={facts} />
              </>
            ) : (
              <Insufficient>
                {level.basis[0] ?? "Your profile does not contain enough information yet."}
              </Insufficient>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle as="h3">Strengths</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {strengths.status === "available" ? (
              <ul className="flex flex-col gap-3">
                {strengths.items.map((item) => (
                  <li key={`${item.kind}-${item.text}`} className="flex flex-col gap-1">
                    <span className="text-body text-foreground">{item.text}</span>
                    <Evidence refs={item.evidence} facts={facts} />
                  </li>
                ))}
              </ul>
            ) : (
              <Insufficient>
                Add experience with descriptions, skills, education or certifications to show your
                strengths.
              </Insufficient>
            )}
          </CardContent>
        </Card>
      </div>
      <MissingInformation data={data} />
      <NextSteps data={data} />
    </section>
  );
}

function MissingInformation({ data }: { readonly data: CareerAnalysis }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h3">Missing profile information</CardTitle>
      </CardHeader>
      <CardContent>
        {data.missing_information.length === 0 ? (
          <p className="text-body-sm text-muted-foreground">
            Your profile has what the analysis needs.
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {data.missing_information.map((item) => (
              <li
                key={item.key}
                className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"
              >
                <span className="text-body-sm text-foreground">{item.text}</span>
                <Link href={item.link.href} className="text-body-sm text-primary underline">
                  {item.link.label}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function NextSteps({ data }: { readonly data: CareerAnalysis }) {
  const paths = data.paths.items;
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h3">Paths and next steps</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {data.paths.status === "unavailable" ? (
          <p className="text-body-sm text-muted-foreground">{data.catalogue.notice}</p>
        ) : paths.length > 0 ? (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-body-sm text-muted-foreground">
                Roles you could work toward:
              </span>
              <FixtureBadge />
            </div>
            <ul className="flex flex-wrap gap-2">
              {paths.map((path) => (
                <li key={path.role.id}>
                  <Badge tone="outline">
                    {path.role.title} · {LEVEL_LABEL[path.role.level] ?? path.role.level}
                  </Badge>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <Insufficient>
            Name a target role, or add skills and experience, to see career paths.
          </Insufficient>
        )}
        <ol className="flex flex-col gap-3">
          {data.action_plan.slice(0, HOME_ACTIONS).map((action) => (
            <li key={action.id} className="flex flex-col gap-1">
              <span className="text-body text-foreground">
                {action.priority}. {action.title}
              </span>
              <span className="text-body-sm text-muted-foreground">{action.reason}</span>
              {action.link ? (
                <Link href={action.link.href} className="text-body-sm text-primary underline">
                  {action.link.label}
                </Link>
              ) : null}
            </li>
          ))}
        </ol>
        <ButtonLink href={GROW_PATH} variant="outline" className="self-start">
          See career paths and your full plan
        </ButtonLink>
      </CardContent>
    </Card>
  );
}
