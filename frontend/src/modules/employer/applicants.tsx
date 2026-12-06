"use client";

/**
 * The employer applicant pipeline for one job (Package 5C, docs/package-5c/README.md):
 * a list of applications and a detail view showing the candidate's submitted snapshot,
 * the allowed next status and internal notes. The backend enforces every rule again
 * (scope, role, transitions, revision); this screen only offers what it allows.
 * Package 6A: while the organization is not verified the backend refuses every
 * applicant route (`organization_unverified`) and these screens show a paused state.
 */
import Link from "next/link";
import { useCallback, useEffect, useState, type SubmitEvent } from "react";
import { SharedProfileView } from "@/components/applications/shared-profile";
import { LoadError } from "@/components/states/load-error";
import { EmptyState, NotFoundState, PermissionDeniedState } from "@/components/states/status-state";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/dialog";
import { describedBy, Field, Textarea } from "@/components/ui/field";
import { LoadingState } from "@/components/ui/loading";
import { PageHeader } from "@/components/ui/page-header";
import { isFullPage, rowsShown, StatTiles } from "@/components/ui/stat-tiles";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/table";
import { ApiError } from "@/lib/api/client";
import { ApplicationStatusBadge } from "@/components/applications/status-badge";
import { APPLICATION_STATUS_LABEL } from "@/lib/applications/labels";
import type { ApplicationStatus } from "@/lib/applications/types";
import { formatDate } from "@/lib/jobs/labels";
import {
  applicantsApi,
  NOTE_MAX,
  NOTES_SHOWN,
  TRANSITION_LABEL,
  type Applicant,
  type ApplicantJob,
  type ApplicantSummary,
  type EmployerTransition,
} from "./applicants-api";
import { messageFor } from "./errors";
import { JOBS_PATH } from "./job-list";

export function applicantsPath(jobId: string): string {
  return `${JOBS_PATH}/${jobId}/applicants`;
}

export const PAUSED_TEXT =
  "Applicant review is paused because your organization's verification was revoked. It resumes once the platform team verifies your organization again. Candidates can still see and withdraw their applications.";

const MESSAGES: Record<string, string> = {
  stale_revision:
    "This application changed since you opened it (a colleague or the candidate acted). We loaded the latest version: check it and try again.",
  invalid_transition:
    "That status change is no longer possible. We loaded the application's current status.",
  permission_denied: "Only organization owners and admins can review applicants.",
  organization_unverified: PAUSED_TEXT,
  not_found: "This application was not found for this job.",
};

function message(error: unknown): string {
  if (error instanceof ApiError) return MESSAGES[error.code] ?? messageFor(error);
  return messageFor(error);
}

export { ApplicationStatusBadge };

type Gate =
  | { kind: "loading" }
  | { kind: "missing" }
  | { kind: "paused" }
  | { kind: "denied" }
  | { kind: "error"; message: string };

function GateView({
  gate,
  what,
  onRetry,
}: {
  readonly gate: Gate;
  readonly what: string;
  readonly onRetry: () => void;
}) {
  if (gate.kind === "loading") return <LoadingState label={`Loading the ${what}`} />;
  if (gate.kind === "denied")
    return (
      <PermissionDeniedState
        headingLevel={1}
        title="Applicant review is for owners and admins"
        description="Your role in this organization does not include reviewing applicants. Ask an owner or admin of your organization if you need access."
        action={
          <ButtonLink href={JOBS_PATH} variant="outline" leadingIcon="chevron-left">
            Back to jobs
          </ButtonLink>
        }
      />
    );
  if (gate.kind === "paused")
    return (
      <div className="flex flex-col gap-6">
        <PageHeader
          title={what === "applicants" ? "Applicants" : "Application"}
          icon="pause-circle"
          breadcrumbs={[
            { label: "Employer", href: "/employer" },
            { label: "Jobs", href: JOBS_PATH },
            { label: what === "applicants" ? "Applicants" : "Application" },
          ]}
        />
        <Alert tone="warning" title="Applicant review is paused">
          {PAUSED_TEXT}
        </Alert>
        <Link href={JOBS_PATH} className="text-primary underline-offset-4 hover:underline">
          Back to jobs
        </Link>
      </div>
    );
  if (gate.kind === "missing")
    return (
      <NotFoundState
        headingLevel={1}
        title={what === "applicants" ? "Job not found" : "Application not found"}
        description={
          what === "applicants"
            ? "This job does not exist in your organization."
            : "This application was not found for this job."
        }
      />
    );
  return (
    <LoadError
      headingLevel={1}
      title={`The ${what} could not be loaded`}
      message={gate.message}
      onRetry={onRetry}
    />
  );
}

function failed(error: unknown): Gate {
  if (error instanceof ApiError && error.status === 404) return { kind: "missing" };
  if (error instanceof ApiError && error.code === "organization_unverified")
    return { kind: "paused" };
  if (error instanceof ApiError && error.code === "permission_denied") return { kind: "denied" };
  return { kind: "error", message: message(error) };
}

function crumbs(job: ApplicantJob, last?: string) {
  return [
    { label: "Employer", href: "/employer" },
    { label: "Jobs", href: JOBS_PATH },
    { label: job.title, href: `${JOBS_PATH}/${job.id}` },
    last ? { label: "Applicants", href: applicantsPath(job.id) } : { label: "Applicants" },
    ...(last ? [{ label: last }] : []),
  ];
}

export function ApplicantList({ jobId }: { readonly jobId: string }) {
  const [state, setState] = useState<
    Gate | { kind: "ready"; job: ApplicantJob; applications: readonly ApplicantSummary[] }
  >({ kind: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    applicantsApi.list(jobId).then(
      ({ job, applications }) => {
        if (active) setState({ kind: "ready", job, applications });
      },
      (error: unknown) => {
        if (active) setState(failed(error));
      },
    );
    return () => {
      active = false;
    };
  }, [jobId, attempt]);

  const retry = () => {
    setState({ kind: "loading" });
    setAttempt((n) => n + 1);
  };

  if (state.kind !== "ready") return <GateView gate={state} what="applicants" onRetry={retry} />;
  const { job, applications } = state;
  const count = (...statuses: ApplicationStatus[]) =>
    applications.filter((a) => statuses.includes(a.status)).length;
  const scope = {
    shown: applications.length,
    noun: { one: "application", many: "applications" },
  } as const;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Applicants"
        icon="users"
        description={`${job.title} · ${isFullPage(scope) ? `latest ${rowsShown(scope)}` : rowsShown(scope)} shown`}
        breadcrumbs={crumbs(job)}
      />
      {applications.length === 0 ? (
        <EmptyState
          title="No applications yet"
          description="Applications to this job appear here with exactly what each candidate shared."
        />
      ) : (
        <>
          <StatTiles
            label="Applications by status"
            scope={scope}
            items={[
              { label: "New", value: count("submitted"), icon: "inbox", tone: "primary" },
              { label: "In review", value: count("in_review"), icon: "search", tone: "neutral" },
              { label: "Shortlisted", value: count("shortlisted"), icon: "star", tone: "success" },
              {
                label: "Not selected or withdrawn",
                value: count("rejected", "withdrawn"),
                icon: "x",
                tone: "neutral",
              },
            ]}
          />
          <Table caption={`Applications to ${job.title}`} captionHidden stack>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Candidate</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell>Applied</TableHeaderCell>
                <TableHeaderCell>Last change</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {applications.map((application) => {
                const name = application.candidate.full_name || "Unnamed candidate";
                return (
                  <TableRow key={application.id}>
                    <TableCell primary>
                      <span className="flex items-center gap-3">
                        <Avatar name={name} size="md" decorative />
                        <span className="flex min-w-0 flex-col">
                          <Link
                            href={`${applicantsPath(job.id)}/${application.id}`}
                            className="text-foreground hover:text-primary font-semibold underline-offset-4 hover:underline"
                          >
                            {name}
                          </Link>
                          {application.candidate.headline && (
                            <span className="text-body-sm text-muted-foreground">
                              {application.candidate.headline}
                            </span>
                          )}
                        </span>
                      </span>
                    </TableCell>
                    <TableCell label="Status">
                      <ApplicationStatusBadge status={application.status} />
                    </TableCell>
                    <TableCell label="Applied" className="whitespace-nowrap">
                      {formatDate(application.submitted_at)}
                    </TableCell>
                    <TableCell label="Last change" className="whitespace-nowrap">
                      {formatDate(application.status_changed_at)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </>
      )}
    </div>
  );
}

const CLOSED_TEXT: Partial<Record<ApplicationStatus, string>> = {
  withdrawn: "The candidate withdrew this application. Its status can no longer change.",
  rejected: "This application was rejected. Its status can no longer change.",
};

export function ApplicantDetail({
  jobId,
  applicationId,
}: {
  readonly jobId: string;
  readonly applicationId: string;
}) {
  const [state, setState] = useState<Gate | { kind: "ready"; applicant: Applicant }>({
    kind: "loading",
  });
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmReject, setConfirmReject] = useState(false);
  const [note, setNote] = useState("");

  const load = useCallback(() => {
    applicantsApi.get(jobId, applicationId).then(
      (applicant) => {
        setState({ kind: "ready", applicant });
      },
      (error: unknown) => {
        setState(failed(error));
      },
    );
  }, [jobId, applicationId]);
  useEffect(load, [load]);

  if (state.kind !== "ready")
    return (
      <GateView
        gate={state}
        what="application"
        onRetry={() => {
          setState({ kind: "loading" });
          load();
        }}
      />
    );
  const { applicant } = state;
  const name = applicant.candidate.full_name || "Unnamed candidate";
  const noteTooLong = note.length > NOTE_MAX;

  function act(run: () => Promise<Applicant>, success: string, after?: () => void) {
    setBusy(true);
    setNotice(null);
    run().then(
      (updated) => {
        setBusy(false);
        setState({ kind: "ready", applicant: updated });
        setNotice({ tone: "success", text: success });
        after?.();
      },
      (error: unknown) => {
        setBusy(false);
        if (error instanceof ApiError && error.code === "organization_unverified") {
          // Revoked while this page was open: hide the application, show the pause.
          setState({ kind: "paused" });
          return;
        }
        setNotice({ tone: "error", text: message(error) });
        if (
          error instanceof ApiError &&
          (error.code === "stale_revision" || error.code === "invalid_transition")
        )
          load();
      },
    );
  }

  function move(to: EmployerTransition) {
    act(
      () => applicantsApi.changeStatus(jobId, applicationId, to, applicant.revision),
      `Status changed to ${APPLICATION_STATUS_LABEL[to]}.`,
    );
  }

  function addNote(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!note.trim() || noteTooLong) return;
    act(
      () => applicantsApi.addNote(jobId, applicationId, note.trim()),
      "Note added.",
      () => {
        setNote("");
      },
    );
  }

  const forward = applicant.allowed_transitions.filter((t) => t !== "rejected");
  const canReject = applicant.allowed_transitions.includes("rejected");

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={name}
        icon="user"
        description={[applicant.candidate.headline, `Applied to ${applicant.job.title}`]
          .filter(Boolean)
          .join(" · ")}
        breadcrumbs={crumbs(applicant.job, name)}
        meta={<ApplicationStatusBadge status={applicant.status} />}
      />
      {notice && (
        <Alert tone={notice.tone} live={notice.tone === "error" ? "alert" : "status"}>
          {notice.text}
        </Alert>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle as="h2">Submitted application</CardTitle>
            <p className="text-body-sm text-muted-foreground">
              Exactly what the candidate shared on {formatDate(applicant.submitted_at)}. Later
              profile changes do not change it.
            </p>
          </CardHeader>
          <CardContent>
            <SharedProfileView shared={applicant.shared} />
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6 lg:sticky lg:top-6">
          <Card>
            <CardHeader>
              <CardTitle as="h2">Status</CardTitle>
              <p className="text-body-sm text-muted-foreground">
                Submitted {formatDate(applicant.submitted_at)} · Last change{" "}
                {formatDate(applicant.status_changed_at)}
              </p>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {applicant.allowed_transitions.length === 0 ? (
                <p className="text-body-sm text-muted-foreground">
                  {CLOSED_TEXT[applicant.status] ?? "No status change is available."}
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {forward.map((to) => (
                    <Button
                      key={to}
                      variant="primary"
                      disabled={busy}
                      onClick={() => {
                        move(to);
                      }}
                    >
                      {TRANSITION_LABEL[to]}
                    </Button>
                  ))}
                  {canReject && (
                    <Button
                      variant="destructive"
                      disabled={busy}
                      onClick={() => {
                        setConfirmReject(true);
                      }}
                    >
                      {TRANSITION_LABEL.rejected}
                    </Button>
                  )}
                </div>
              )}
              <p className="text-body-sm text-muted-foreground">
                The candidate sees the status (a rejection reads &ldquo;Not selected&rdquo;), but
                not your notes or who changed it.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle as="h2">Internal notes</CardTitle>
              <p className="text-body-sm text-muted-foreground">
                Visible to owners and admins of your organization. Never shown to the candidate.
              </p>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {applicant.older_notes_omitted > 0 && (
                <Alert tone="info" live="status">
                  Showing the newest {NOTES_SHOWN} notes.{" "}
                  {applicant.older_notes_omitted === 1
                    ? "1 older note is not shown."
                    : `${String(applicant.older_notes_omitted)} older notes are not shown.`}
                </Alert>
              )}
              {applicant.notes.length === 0 ? (
                <p className="text-body-sm text-muted-foreground">No notes yet.</p>
              ) : (
                <ul className="flex flex-col gap-3" aria-label="Internal notes">
                  {applicant.notes.map((n) => (
                    <li key={n.id} className="bg-muted/50 flex gap-3 rounded-(--card-radius) p-3">
                      <Avatar name={n.author.full_name} size="sm" decorative />
                      <div className="flex min-w-0 flex-col gap-1">
                        <p className="text-body-sm text-muted-foreground">
                          <span className="text-foreground font-medium">{n.author.full_name}</span>{" "}
                          · {formatDate(n.created_at)}
                        </p>
                        <p className="text-body-sm whitespace-pre-wrap">{n.body}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              <form className="flex flex-col gap-3" onSubmit={addNote}>
                <Field
                  id="applicant-note"
                  label="Add a note"
                  description={`Up to ${String(NOTE_MAX)} characters. Notes cannot be edited or deleted.`}
                  error={noteTooLong ? `Use at most ${String(NOTE_MAX)} characters.` : undefined}
                >
                  <Textarea
                    id="applicant-note"
                    rows={3}
                    value={note}
                    aria-describedby={describedBy("applicant-note", {
                      description: true,
                      error: noteTooLong,
                    })}
                    aria-invalid={noteTooLong || undefined}
                    onChange={(event) => {
                      setNote(event.target.value);
                    }}
                  />
                </Field>
                <Button
                  type="submit"
                  variant="outline"
                  className="self-start"
                  disabled={busy || !note.trim() || noteTooLong}
                >
                  Add note
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>

      <Link
        href={applicantsPath(applicant.job.id)}
        className="text-primary self-start underline-offset-4 hover:underline"
      >
        Back to applicants
      </Link>

      <ConfirmDialog
        open={confirmReject}
        onOpenChange={setConfirmReject}
        tone="destructive"
        title="Reject this application?"
        description="The candidate will see it as not selected. Its status cannot change after this."
        confirmLabel="Reject"
        onConfirm={() => {
          move("rejected");
        }}
      >
        <p className="text-body-sm">
          <span className="font-medium">{name}</span> · {applicant.job.title}
        </p>
      </ConfirmDialog>
    </div>
  );
}
