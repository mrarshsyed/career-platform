"use client";

/**
 * Grow (Package 4): career paths, why each fits, requirements by status with their
 * basis, and the prioritized action plan. Requirements come from the labelled
 * fixture catalogue (DEC-4-2). A profile cannot prove that a skill is absent, so
 * "not mentioned" is shown separately from real gaps.
 */
import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton, Spinner } from "@/components/ui/loading";
import type { CareerAnalysis, CareerPath, Requirement, RequirementStatus } from "./career-api";
import { Insufficient } from "./career-overview";
import {
  Evidence,
  FixtureBadge,
  FixtureNotice,
  LEVEL_LABEL,
  useCareerAnalysis,
} from "./career-shared";

export const GROUPS: readonly {
  readonly id: string;
  readonly title: string;
  readonly hint: string;
  readonly statuses: readonly RequirementStatus[];
}[] = [
  {
    id: "gaps",
    title: "Gaps to build",
    hint: "Your profile shows these below, or different from, what the role asks for.",
    statuses: ["below_level", "insufficient_experience", "expired", "not_matched"],
  },
  {
    id: "unconfirmed",
    title: "Not yet confirmed",
    hint: "Your profile lists these, but without the detail needed to check them against the role. Add the detail to confirm them.",
    statuses: ["level_unconfirmed", "unconfirmed"],
  },
  {
    id: "mentioned",
    title: "Mentioned but not listed",
    hint: "Your experience mentions these, but they are not in your skills. Add them if you have them.",
    statuses: ["mentioned_not_listed"],
  },
  {
    id: "silent",
    title: "Not in your profile",
    hint: "Your profile does not mention these. That does not mean you lack them: add them if you have them, or plan to build them.",
    statuses: ["not_mentioned"],
  },
  { id: "met", title: "Met", hint: "Your profile shows these.", statuses: ["met"] },
];

export function CareerPaths() {
  const state = useCareerAnalysis();
  if (state.kind === "error")
    return (
      <Alert tone="error" title="Your career paths could not be loaded">
        {state.message}
      </Alert>
    );
  if (state.kind === "loading")
    return (
      <Card aria-busy="true">
        <CardContent className="flex flex-col gap-3">
          <Spinner label="Loading your career paths" />
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-4 w-2/3" />
        </CardContent>
      </Card>
    );
  return <PathsContent data={state.data} />;
}

export function PathsContent({ data }: { readonly data: CareerAnalysis }) {
  const { paths } = data;
  return (
    <div className="flex flex-col gap-6">
      {data.catalogue.fixture ? <FixtureNotice notice={data.catalogue.notice} /> : null}
      <section aria-labelledby="paths-title" className="flex flex-col gap-4">
        <h2 id="paths-title" className="text-h3 text-foreground">
          Career paths
        </h2>
        {paths.unmatched_targets.length > 0 ? (
          <Alert tone="info" title="Some of your targets are not in the test catalogue">
            {paths.unmatched_targets.join(", ")}: their requirements cannot be compared yet.
          </Alert>
        ) : null}
        {paths.status === "unavailable" ? (
          <Alert tone="info" title="Career paths are not available yet">
            {data.catalogue.notice}
          </Alert>
        ) : paths.items.length === 0 ? (
          <Card>
            <CardContent>
              <Insufficient>
                Name a target role, or add skills and experience, so paths can be suggested.
              </Insufficient>
            </CardContent>
          </Card>
        ) : (
          paths.items.map((path) => <PathCard key={path.role.id} path={path} data={data} />)
        )}
      </section>
      <ActionPlan data={data} />
    </div>
  );
}

function PathCard({ path, data }: { readonly path: CareerPath; readonly data: CareerAnalysis }) {
  const headingId = `path-${path.role.id}`;
  return (
    <Card aria-labelledby={headingId}>
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <h3 id={headingId} className="text-h4 text-foreground">
            {path.role.title}
          </h3>
          <Badge tone="outline">{LEVEL_LABEL[path.role.level] ?? path.role.level}</Badge>
          <FixtureBadge />
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <h4 className="text-label-lg text-foreground">Why this path fits</h4>
          <ul className="flex flex-col gap-2">
            {path.fit.map((reason) => (
              <li key={reason.text} className="flex flex-col gap-1">
                <span className="text-body-sm text-foreground">{reason.text}</span>
                <Evidence refs={reason.evidence} facts={data.facts} />
              </li>
            ))}
          </ul>
        </div>
        {GROUPS.map((group) => {
          const items = path.requirements.filter((r) => group.statuses.includes(r.status));
          if (items.length === 0) return null;
          return (
            <div key={group.id} className="flex flex-col gap-2" data-group={group.id}>
              <h4 className="text-label-lg text-foreground">{group.title}</h4>
              <p className="text-body-sm text-muted-foreground">{group.hint}</p>
              <ul className="flex flex-col gap-3">
                {items.map((req) => (
                  <RequirementItem key={req.id} req={req} data={data} />
                ))}
              </ul>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

function RequirementItem({
  req,
  data,
}: {
  readonly req: Requirement;
  readonly data: CareerAnalysis;
}) {
  return (
    <li className="flex flex-col gap-1 border-s-2 border-border ps-3">
      <span className="flex flex-wrap items-center gap-2 text-body text-foreground">
        {req.name}
        <Badge tone={req.importance === "core" ? "primary" : "neutral"}>
          {req.importance === "core" ? "Core" : "Helpful"}
        </Badge>
      </span>
      <span className="text-body-sm text-foreground">{req.detail}</span>
      <Evidence refs={req.evidence} facts={data.facts} />
      <span className="text-body-sm text-muted-foreground">Basis: {req.basis}</span>
    </li>
  );
}

function ActionPlan({ data }: { readonly data: CareerAnalysis }) {
  return (
    <section aria-labelledby="plan-title" className="flex flex-col gap-4">
      <h2 id="plan-title" className="text-h3 text-foreground">
        Your next steps
      </h2>
      <Card>
        <CardContent>
          <ol className="flex flex-col gap-4">
            {data.action_plan.map((action) => (
              <li key={action.id} className="flex flex-col gap-1">
                <span className="text-body text-foreground">
                  {action.priority}. {action.title}
                </span>
                <span className="text-body-sm text-muted-foreground">{action.reason}</span>
                <Evidence refs={action.evidence} facts={data.facts} />
                {action.link ? (
                  <Link href={action.link.href} className="text-body-sm text-primary underline">
                    {action.link.label}
                  </Link>
                ) : null}
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </section>
  );
}
