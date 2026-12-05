"use client";

/**
 * Opportunities (Package 5A): published jobs from verified employers that have not
 * reached their closing date. No matching yet: jobs are listed newest first and the
 * screen says so. Nothing here is sample data.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { EmptyState, NotFoundState } from "@/components/states/status-state";
import { Alert } from "@/components/ui/alert";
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
import { publicJobsApi, type JobPage, type PublicJob } from "./jobs-api";

export const OPPORTUNITIES_PATH = "/career/opportunities";

function place(job: PublicJob): string {
  return [job.location.city, job.location.country].filter(Boolean).join(", ");
}

function Facts({ job }: { readonly job: PublicJob }) {
  const salary = formatSalary(job.salary);
  return (
    <div className="flex flex-wrap gap-2">
      <Badge tone="neutral">
        {EMPLOYMENT_TYPE_LABEL[job.employment_type] ?? job.employment_type}
      </Badge>
      <Badge tone="neutral">{WORKPLACE_TYPE_LABEL[job.workplace_type] ?? job.workplace_type}</Badge>
      {place(job) && <Badge tone="outline">{place(job)}</Badge>}
      {salary && <Badge tone="outline">{salary}</Badge>}
    </div>
  );
}

export function MatchingNotice() {
  return (
    <Alert tone="info">
      These are all open jobs from verified employers, newest first. Matching them to your profile
      is not available yet.
    </Alert>
  );
}

export function OpportunityList() {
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
      <MatchingNotice />
      {data.jobs.length === 0 ? (
        <EmptyState
          title="No open jobs right now"
          description="Verified employers have not published any jobs that are still open. Check back later."
        />
      ) : (
        <ul className="flex flex-col gap-3" aria-label="Open jobs">
          {data.jobs.map((job) => (
            <li key={job.id}>
              <Card>
                <CardHeader>
                  <CardTitle as="h2">
                    <Link
                      href={`${OPPORTUNITIES_PATH}/${job.id}`}
                      className="underline-offset-4 hover:underline"
                    >
                      {job.title}
                    </Link>
                  </CardTitle>
                  <p className="text-body-sm text-muted-foreground">{job.organization.name}</p>
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                  <Facts job={job} />
                  <p className="text-body-sm text-muted-foreground">
                    Closes {formatDate(job.expires_at)}
                  </p>
                </CardContent>
              </Card>
            </li>
          ))}
        </ul>
      )}
      {(page > 1 || data.has_next) && (
        <div className="flex gap-3">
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
        </div>
      )}
    </div>
  );
}

export function OpportunityDetail({ jobId }: { readonly jobId: string }) {
  const [state, setState] = useState<
    | { kind: "loading" }
    | { kind: "gone" }
    | { kind: "error"; message: string }
    | { kind: "ready"; job: PublicJob }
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
        action={<ButtonLink href={OPPORTUNITIES_PATH}>See open jobs</ButtonLink>}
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
        breadcrumbs={[{ label: "Opportunities", href: OPPORTUNITIES_PATH }, { label: job.title }]}
      />
      <Facts job={job} />
      <Card>
        <CardHeader>
          <CardTitle as="h2">About the job</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-body-md whitespace-pre-line">{job.description}</p>
        </CardContent>
      </Card>
      <p className="text-body-sm text-muted-foreground">
        Published {formatDate(job.published_at)} · Closes {formatDate(job.expires_at)}
      </p>
      <Alert tone="info">Applying through the platform is not available yet.</Alert>
    </div>
  );
}
