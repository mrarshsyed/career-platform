"use client";

/**
 * Opportunities (Package 5A, extended in 5B): published jobs from verified employers
 * that have not reached their closing date, newest first. Package 5B adds a
 * per-condition comparison with the candidate's saved profile (no score or ranking)
 * and applying through a review step. Nothing here is sample data.
 *
 * Launch polish: the list follows the reference's card grid (design-reference
 * `candidate/Opportunities.tsx`) and the detail its two-column layout
 * (`OpportunityDetail.tsx`), without the reference's invented match percentages.
 * The same components serve the public job pages (`/jobs`), where a visitor sees
 * the job but no comparison, and applying leads through sign-in or registration
 * back to the job (docs/launch/PUBLIC_JOURNEYS.md).
 */
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ApplicationStatusBadge } from "@/components/applications/status-badge";
import { Icon, type IconName } from "@/components/icons/icons";
import { EmptyState, NotFoundState } from "@/components/states/status-state";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingState } from "@/components/ui/loading";
import { PageHeader } from "@/components/ui/page-header";
import { ApiError } from "@/lib/api/client";
import {
  EMPLOYMENT_TYPE_LABEL,
  formatDate,
  formatSalary,
  WORKPLACE_TYPE_LABEL,
} from "@/lib/jobs/labels";
import { messageFor } from "./errors";
import { ComparisonSummary, JobComparison } from "./job-comparison";
import { publicJobsApi, type CandidateJob, type JobPage, type PublicJob } from "./jobs-api";

export const OPPORTUNITIES_PATH = "/career/opportunities";
export const APPLICATIONS_PATH = "/career/applications";
/** Public job pages (no account needed). */
export const PUBLIC_JOBS_PATH = "/jobs";

/**
 * "candidate": a signed-in candidate with comparison and application status.
 * "public": an anonymous visitor (or a non-candidate account); no comparison.
 */
export type JobAudience = "candidate" | "public";

/** A job as either audience receives it: comparison and application only for candidates. */
export type JobView = PublicJob & Partial<Pick<CandidateJob, "comparison" | "application">>;

function basePath(audience: JobAudience): string {
  return audience === "candidate" ? OPPORTUNITIES_PATH : PUBLIC_JOBS_PATH;
}

/** Where applying starts for a visitor: sign-in, then back to the candidate apply step. */
export function applyPathFor(jobId: string): string {
  return `${OPPORTUNITIES_PATH}/${jobId}/apply`;
}

function place(job: PublicJob): string {
  return [job.location.city, job.location.country].filter(Boolean).join(", ");
}

function Meta({ icon, children }: { readonly icon: IconName; readonly children: ReactNode }) {
  return (
    <span className="text-body-sm text-muted-foreground inline-flex items-center gap-1">
      <Icon name={icon} className="size-3.5 shrink-0" />
      {children}
    </span>
  );
}

/** Stated conditions of a job: type, arrangement, place and salary. */
export function Facts({ job }: { readonly job: PublicJob }) {
  const salary = formatSalary(job.salary);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      {place(job) && <Meta icon="building">{place(job)}</Meta>}
      <Badge tone="primary">{WORKPLACE_TYPE_LABEL[job.workplace_type] ?? job.workplace_type}</Badge>
      <Badge tone="neutral">
        {EMPLOYMENT_TYPE_LABEL[job.employment_type] ?? job.employment_type}
      </Badge>
      {salary && <span className="text-label-md text-success-surface-foreground">{salary}</span>}
    </div>
  );
}

export function MatchingNotice() {
  return (
    <Alert tone="info">
      These are all open jobs from verified employers, newest first. Each job shows how its stated
      conditions compare with your saved profile. Jobs are not scored or ranked for you.
    </Alert>
  );
}

function PublicNotice() {
  return (
    <Alert tone="info">
      Open jobs from verified employers, newest first.{" "}
      <Link
        className="text-primary font-medium hover:underline"
        href="/sign-in?next=/career/opportunities"
      >
        Sign in
      </Link>{" "}
      to compare each job with your profile and apply.
    </Alert>
  );
}

function JobCard({ job, audience }: { readonly job: JobView; readonly audience: JobAudience }) {
  const href = `${basePath(audience)}/${job.id}`;
  return (
    <Card className="flex h-full flex-col transition-shadow hover:shadow-(--shadow-md)">
      <CardHeader className="flex-row items-start gap-3">
        <Avatar name={job.organization.name} size="md" decorative className="rounded-lg" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <CardTitle as="h2" className="text-h6 sm:text-h5">
            <Link href={href} className="hover:text-primary underline-offset-4 hover:underline">
              {job.title}
            </Link>
          </CardTitle>
          <p className="text-body-sm text-muted-foreground">{job.organization.name}</p>
        </div>
        {job.application && (
          <ApplicationStatusBadge status={job.application.status} className="ms-auto" />
        )}
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        <Facts job={job} />
        {job.comparison && <ComparisonSummary comparison={job.comparison} />}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="text-body-xs text-muted-foreground">
            Closes {formatDate(job.expires_at)}
          </span>
          <ButtonLink href={href} variant="outline" size="sm" aria-label={`View ${job.title}`}>
            View details
          </ButtonLink>
        </div>
      </CardContent>
    </Card>
  );
}

export function OpportunityList({ audience = "candidate" }: { readonly audience?: JobAudience }) {
  const [page, setPage] = useState(1);
  const [state, setState] = useState<
    { kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; data: JobPage }
  >({ kind: "loading" });

  useEffect(() => {
    let active = true;
    publicJobsApi.list(page).then(
      (data) => {
        if (active) setState({ kind: "ready", data });
      },
      (error: unknown) => {
        if (active) setState({ kind: "error", message: messageFor(error) });
      },
    );
    return () => {
      active = false;
    };
  }, [page]);

  if (state.kind === "loading") return <LoadingState label="Loading opportunities" />;
  if (state.kind === "error")
    return (
      <Alert tone="error" title="Opportunities could not be loaded">
        {state.message}
      </Alert>
    );
  const { data } = state;
  return (
    <div className="flex flex-col gap-4">
      {audience === "candidate" ? <MatchingNotice /> : <PublicNotice />}
      {data.jobs.length === 0 ? (
        <EmptyState
          title="No open jobs right now"
          description="Verified employers have not published any jobs that are still open. Check back later."
        />
      ) : (
        <ul className="grid gap-4 lg:grid-cols-2" aria-label="Open jobs">
          {data.jobs.map((job) => (
            <li key={job.id}>
              <JobCard job={job} audience={audience} />
            </li>
          ))}
        </ul>
      )}
      {(page > 1 || data.has_next) && (
        <nav aria-label="Pages" className="flex gap-3">
          <Button
            variant="outline"
            disabled={page === 1}
            onClick={() => {
              setState({ kind: "loading" });
              setPage(page - 1);
            }}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            disabled={!data.has_next}
            onClick={() => {
              setState({ kind: "loading" });
              setPage(page + 1);
            }}
          >
            Next
          </Button>
        </nav>
      )}
    </div>
  );
}

export function OpportunityDetail({
  jobId,
  audience = "candidate",
}: {
  readonly jobId: string;
  readonly audience?: JobAudience;
}) {
  const [state, setState] = useState<
    | { kind: "loading" }
    | { kind: "gone" }
    | { kind: "error"; message: string }
    | { kind: "ready"; job: JobView }
  >({ kind: "loading" });

  useEffect(() => {
    let active = true;
    publicJobsApi.get(jobId).then(
      (job) => {
        if (active) setState({ kind: "ready", job });
      },
      (error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 404) setState({ kind: "gone" });
        else setState({ kind: "error", message: messageFor(error) });
      },
    );
    return () => {
      active = false;
    };
  }, [jobId]);

  if (state.kind === "loading") return <LoadingState label="Loading the job" />;
  if (state.kind === "gone")
    return (
      <NotFoundState
        headingLevel={1}
        title="This job is not available"
        description="It may have closed, reached its closing date or been removed by the employer."
        action={<ButtonLink href={basePath(audience)}>See open jobs</ButtonLink>}
      />
    );
  if (state.kind === "error")
    return (
      <Alert tone="error" title="The job could not be loaded">
        {state.message}
      </Alert>
    );
  const { job } = state;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={job.title}
        description={job.organization.name}
        breadcrumbs={[
          { label: audience === "candidate" ? "Opportunities" : "Jobs", href: basePath(audience) },
          { label: job.title },
        ]}
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardContent className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <Avatar name={job.organization.name} size="lg" decorative className="rounded-xl" />
                <div className="flex flex-col">
                  <span className="text-label-lg">{job.organization.name}</span>
                  <span className="text-body-sm text-muted-foreground">Verified employer</span>
                </div>
              </div>
              <Facts job={job} />
              <p className="text-body-sm text-muted-foreground">
                Published {formatDate(job.published_at)} · Closes {formatDate(job.expires_at)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle as="h2">About the job</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-body-sm sm:text-body-md whitespace-pre-line">{job.description}</p>
            </CardContent>
          </Card>
          {job.comparison && (
            <Card>
              <CardHeader>
                <CardTitle as="h2">Compared with your profile</CardTitle>
              </CardHeader>
              <CardContent>
                <JobComparison comparison={job.comparison} />
              </CardContent>
            </Card>
          )}
        </div>
        <aside aria-label="Apply" className="flex flex-col gap-4 lg:sticky lg:top-20">
          <Card>
            <CardHeader>
              <CardTitle as="h2" className="text-h6">
                {job.application ? "Your application" : "Apply"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {audience === "candidate" ? <ApplyAction job={job} /> : <VisitorApply job={job} />}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function ApplyAction({ job }: { readonly job: JobView }) {
  if (job.application) {
    const withdrawn = job.application.status === "withdrawn";
    return (
      <div className="flex flex-col gap-3">
        <p className="text-body-sm">
          {withdrawn ? "You withdrew your application to this job" : "You have applied to this job"}
        </p>
        <ApplicationStatusBadge status={job.application.status} className="self-start" />
        <Link
          href={`${APPLICATIONS_PATH}/${job.application.id}`}
          className="text-primary text-label-md hover:underline"
        >
          View your application
        </Link>
        {withdrawn && (
          <p className="text-body-sm text-muted-foreground">A job can be applied to once.</p>
        )}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <ButtonLink href={applyPathFor(job.id)} className="w-full">
        Review and apply
      </ButtonLink>
      <p className="text-body-sm text-muted-foreground">
        You will see exactly what will be shared with {job.organization.name} before you submit.
      </p>
    </div>
  );
}

/** A visitor applies after signing in or creating a verified candidate account. */
function VisitorApply({ job }: { readonly job: JobView }) {
  const next = encodeURIComponent(applyPathFor(job.id));
  return (
    <div className="flex flex-col gap-3">
      <ButtonLink href={`/sign-in?next=${next}`} className="w-full">
        Sign in to apply
      </ButtonLink>
      <ButtonLink
        href={`/register?job=${encodeURIComponent(job.id)}`}
        variant="outline"
        className="w-full"
      >
        Create an account
      </ButtonLink>
      <p className="text-body-sm text-muted-foreground">
        Applying needs a verified candidate account. After you verify your email and sign in, you
        come back to this job.
      </p>
    </div>
  );
}
