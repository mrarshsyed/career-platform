"use client";

/**
 * Employer jobs (Package 5A): the active organization's jobs, its verification state
 * and a short form to start a draft. Drafts are always allowed; publishing needs a
 * verified organization (DEC-5A-3, D-044).
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type SubmitEvent } from "react";
import { CandidateVisibilityBadge, JobStatusBadge } from "@/components/jobs/status-badges";
import { LoadError } from "@/components/states/load-error";
import { EmptyState } from "@/components/states/status-state";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { describedBy, Field, Input } from "@/components/ui/field";
import { LoadingState } from "@/components/ui/loading";
import { StatTiles } from "@/components/ui/stat-tiles";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/table";
import { formatDate } from "@/lib/jobs/labels";
import { fieldErrors, messageFor } from "./errors";
import { jobsApi, type EffectiveStatus, type EmployerJob, type JobsContext } from "./jobs-api";

export const JOBS_PATH = "/employer/jobs";

/** The shared job status label (one wording across employer and Super Admin). */
export function StatusBadge({ status }: { readonly status: EffectiveStatus }) {
  return <JobStatusBadge status={status} />;
}

export function VerificationNotice({ verified }: { readonly verified: boolean }) {
  if (verified)
    return (
      <Alert tone="success" title="Your organization is verified">
        Published jobs are visible to candidates until their closing date.
      </Alert>
    );
  return (
    <Alert tone="warning" title="Your organization is not verified yet">
      You can create and edit drafts. Publishing, and review of any existing applicants, become
      available once the platform team has verified your organization.{" "}
      <Link className="underline" href="/employer/verification">
        Request verification
      </Link>
      .
    </Alert>
  );
}

type State =
  { kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; data: JobsContext };

function summary(jobs: readonly EmployerJob[]) {
  return [
    {
      label: "Visible to candidates",
      value: jobs.filter((j) => j.visible).length,
      icon: "briefcase",
      tone: "success",
    },
    {
      label: "Drafts",
      value: jobs.filter((j) => j.effective_status === "draft").length,
      icon: "pencil",
      tone: "neutral",
    },
    {
      label: "On hold by moderation",
      value: jobs.filter((j) => j.moderation_hold).length,
      icon: "pause-circle",
      tone: "warning",
    },
    {
      label: "Closed or expired",
      value: jobs.filter((j) => j.effective_status === "closed" || j.effective_status === "expired")
        .length,
      icon: "inbox",
      tone: "neutral",
    },
  ] as const;
}

export function JobList() {
  const [state, setState] = useState<State>({ kind: "loading" });
  const load = useCallback(() => {
    jobsApi.list().then(
      (data) => {
        setState({ kind: "ready", data });
      },
      (error: unknown) => {
        setState({ kind: "error", message: messageFor(error) });
      },
    );
  }, []);
  useEffect(load, [load]);
  const retry = () => {
    setState({ kind: "loading" });
    load();
  };

  if (state.kind === "loading") return <LoadingState label="Loading jobs" />;
  if (state.kind === "error")
    return <LoadError title="Jobs could not be loaded" message={state.message} onRetry={retry} />;
  const { data } = state;
  return (
    <div className="flex flex-col gap-6">
      <VerificationNotice verified={data.organization.verification_status === "verified"} />
      {data.jobs.length > 0 && (
        <StatTiles
          label="Job summary"
          items={summary(data.jobs)}
          scope={{ shown: data.jobs.length, noun: { one: "job", many: "jobs" } }}
        />
      )}
      {data.permissions.create && <NewDraftForm />}
      {data.jobs.length === 0 ? (
        <EmptyState
          title="No jobs yet"
          description={
            data.permissions.create
              ? "Start a draft above. Nothing is visible to candidates until it is published."
              : "Your organization has no jobs yet."
          }
        />
      ) : (
        <Table caption={`Jobs at ${data.organization.name}`} stack>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Job</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell>Candidates</TableHeaderCell>
              <TableHeaderCell>Closing date</TableHeaderCell>
              <TableHeaderCell>Updated</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.jobs.map((job) => (
              <TableRow key={job.id}>
                <TableCell primary>
                  <Link
                    href={`${JOBS_PATH}/${job.id}`}
                    className="text-foreground hover:text-primary font-semibold underline-offset-4 hover:underline"
                  >
                    {job.title}
                  </Link>
                  {jobMeta(job) && (
                    <span className="text-body-sm text-muted-foreground block">{jobMeta(job)}</span>
                  )}
                </TableCell>
                <TableCell label="Status">
                  <StatusBadge status={job.effective_status} />
                </TableCell>
                <TableCell label="Candidates">
                  <CandidateVisibilityBadge visible={job.visible} held={!!job.moderation_hold} />
                </TableCell>
                <TableCell label="Closing date" className="whitespace-nowrap">
                  {formatDate(job.expires_at)}
                </TableCell>
                <TableCell label="Updated" className="whitespace-nowrap">
                  {formatDate(job.updated_at)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

/** Location and internal reference under the title, when known. */
function jobMeta(job: EmployerJob): string {
  const place = [job.location_city, job.location_country].filter(Boolean).join(", ");
  return [place, job.internal_reference && `Ref. ${job.internal_reference}`]
    .filter(Boolean)
    .join(" · ");
}

function NewDraftForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | undefined>();

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setFieldError(undefined);
    jobsApi.create({ title }).then(
      (job) => {
        router.push(`${JOBS_PATH}/${job.id}`);
      },
      (err: unknown) => {
        setBusy(false);
        setFieldError(fieldErrors(err).title);
        setError(messageFor(err));
      },
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">Start a new job</CardTitle>
        <p className="text-body-sm text-muted-foreground">
          Give it a title to create a draft. Drafts are visible to your organization only.
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <Field
            id="new-job-title"
            label="Job title"
            required
            error={fieldError}
            className="flex-1"
          >
            <Input
              id="new-job-title"
              value={title}
              maxLength={150}
              required
              aria-invalid={fieldError ? true : undefined}
              aria-describedby={describedBy("new-job-title", { error: fieldError })}
              onChange={(e) => {
                setTitle(e.target.value);
              }}
            />
          </Field>
          <Button type="submit" leadingIcon="plus" disabled={busy}>
            {busy ? "Creating…" : "Create draft"}
          </Button>
        </form>
        {error && !fieldError && (
          <Alert tone="error" live="alert" className="mt-3">
            {error}
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
