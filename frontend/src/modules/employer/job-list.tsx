"use client";

/**
 * Employer jobs (Package 5A): the active organization's jobs, its verification state
 * and a short form to start a draft. Drafts are always allowed; publishing needs a
 * verified organization (DEC-5A-3, D-044).
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type SubmitEvent } from "react";
import { EmptyState } from "@/components/states/status-state";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { describedBy, Field, Input } from "@/components/ui/field";
import { LoadingState } from "@/components/ui/loading";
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
import { jobsApi, STATUS_LABEL, type EffectiveStatus, type JobsContext } from "./jobs-api";

export const JOBS_PATH = "/employer/jobs";

const STATUS_TONE: Record<EffectiveStatus, "neutral" | "success" | "warning" | "outline"> = {
  draft: "neutral",
  published: "success",
  expired: "warning",
  closed: "outline",
};

export function StatusBadge({ status }: { readonly status: EffectiveStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>;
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
      available once the platform team has verified your organization.
    </Alert>
  );
}

type State =
  { kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; data: JobsContext };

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

  if (state.kind === "loading") return <LoadingState label="Loading jobs" />;
  if (state.kind === "error")
    return (
      <Alert tone="error" title="Jobs could not be loaded">
        {state.message}
      </Alert>
    );
  const { data } = state;
  return (
    <div className="flex flex-col gap-6">
      <VerificationNotice verified={data.organization.verification_status === "verified"} />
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
        <Table caption={`Jobs at ${data.organization.name}`}>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Title</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell>Visible to candidates</TableHeaderCell>
              <TableHeaderCell>Closing date</TableHeaderCell>
              <TableHeaderCell>Updated</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.jobs.map((job) => (
              <TableRow key={job.id}>
                <TableCell>
                  <Link
                    href={`${JOBS_PATH}/${job.id}`}
                    className="text-primary font-medium underline-offset-4 hover:underline"
                  >
                    {job.title}
                  </Link>
                </TableCell>
                <TableCell>
                  <StatusBadge status={job.effective_status} />
                </TableCell>
                <TableCell>
                  {job.visible ? "Yes" : "No"}
                  {job.moderation_hold && (
                    <Badge tone="warning" className="ms-2">
                      On hold by moderation
                    </Badge>
                  )}
                </TableCell>
                <TableCell>{formatDate(job.expires_at)}</TableCell>
                <TableCell>{formatDate(job.updated_at)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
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
          <Button type="submit" disabled={busy}>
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
