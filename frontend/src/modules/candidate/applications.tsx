"use client";

/**
 * The candidate's own applications (Package 5B): a list with status, and a detail view
 * that shows exactly what was shared when the application was submitted (the stored
 * snapshot, not the current profile). A submitted application can be withdrawn after
 * a confirmation; a withdrawn one cannot be resubmitted. Package 5C: the status shows
 * the employer's review step (never their notes or who changed it), and withdrawal is
 * available from any active status.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { EmptyState, NotFoundState } from "@/components/states/status-state";
import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/dialog";
import { LoadingState } from "@/components/ui/loading";
import { PageHeader } from "@/components/ui/page-header";
import { ApiError } from "@/lib/api/client";
import { ApplicationStatusBadge } from "@/components/applications/status-badge";
import { Icon } from "@/components/icons/icons";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/cn";
import { isActive } from "@/lib/applications/types";
import { EMPLOYMENT_TYPE_LABEL, formatDate, WORKPLACE_TYPE_LABEL } from "@/lib/jobs/labels";
import { applicationsApi, type Application, type ApplicationSummary } from "./applications-api";
import { messageFor } from "./errors";
import { APPLICATIONS_PATH, OPPORTUNITIES_PATH } from "./opportunities";
import { SharedProfileView } from "@/components/applications/shared-profile";

const WITHDRAW_MESSAGES: Record<string, string> = {
  invalid_transition:
    "This application can no longer be withdrawn. Its current status is shown below.",
  throttled: "Too many changes in a short time. Wait a while and try again.",
};

function StatusBadge({
  application,
  className,
}: {
  readonly application: ApplicationSummary;
  readonly className?: string;
}) {
  return <ApplicationStatusBadge status={application.status} className={className} />;
}

/**
 * Progress through the steps that exist (Package 5C): applied, employer review,
 * shortlist. The reference's tracker also shows interviews, assessments and offers;
 * those stages do not exist yet, so they are not drawn (docs/launch/FIGMA_PARITY.md).
 * Ended applications (not selected, withdrawn) show their status only.
 */
const STAGES = [
  { label: "Applied", reached: ["submitted", "in_review", "shortlisted"] },
  { label: "Employer review", reached: ["in_review", "shortlisted"] },
  { label: "Shortlist", reached: ["shortlisted"] },
] as const;

function StageTracker({ application }: { readonly application: ApplicationSummary }) {
  if (!isActive(application.status)) return null;
  const status = application.status;
  return (
    <ol aria-label="Progress" className="flex items-center gap-2">
      {STAGES.map((stage, index) => {
        const reached = (stage.reached as readonly string[]).includes(status);
        return (
          <li key={stage.label} className="flex flex-1 items-center gap-2">
            <span
              aria-hidden="true"
              className={cn(
                "flex size-5 shrink-0 items-center justify-center rounded-full border-2",
                reached ? "border-primary bg-primary text-primary-foreground" : "border-border",
              )}
            >
              {reached && <Icon name="check" className="size-3" />}
            </span>
            <span
              className={cn(
                "text-body-xs",
                reached ? "text-foreground font-medium" : "text-muted-foreground",
              )}
            >
              {stage.label}
              <span className="sr-only">{reached ? " (reached)" : " (not yet)"}</span>
            </span>
            {index < STAGES.length - 1 && (
              <span
                aria-hidden="true"
                className={cn("h-0.5 flex-1 rounded-full", reached ? "bg-primary" : "bg-border")}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function JobLine({ application }: { readonly application: ApplicationSummary }) {
  const { job } = application;
  return (
    <p className="text-body-sm text-muted-foreground">
      {[
        job.organization.name,
        [job.location.city, job.location.country].filter(Boolean).join(", "),
        EMPLOYMENT_TYPE_LABEL[job.employment_type] ?? job.employment_type,
        WORKPLACE_TYPE_LABEL[job.workplace_type] ?? job.workplace_type,
      ]
        .filter(Boolean)
        .join(" · ")}
    </p>
  );
}

function Dates({ application }: { readonly application: ApplicationSummary }) {
  return (
    <p className="text-body-sm text-muted-foreground">
      Submitted {formatDate(application.submitted_at)}
      {application.withdrawn_at && ` · Withdrawn ${formatDate(application.withdrawn_at)}`}
      {!application.withdrawn_at &&
        application.status !== "submitted" &&
        ` · Updated ${formatDate(application.status_changed_at)}`}
      {!application.job_available && " · The job is no longer open"}
    </p>
  );
}

export function ApplicationList() {
  const [state, setState] = useState<
    | { kind: "loading" }
    | { kind: "error"; message: string }
    | { kind: "ready"; applications: readonly ApplicationSummary[] }
  >({ kind: "loading" });

  useEffect(() => {
    let active = true;
    applicationsApi.list().then(
      ({ applications }) => {
        if (active) setState({ kind: "ready", applications });
      },
      (error: unknown) => {
        if (active) setState({ kind: "error", message: messageFor(error) });
      },
    );
    return () => {
      active = false;
    };
  }, []);

  if (state.kind === "loading") return <LoadingState label="Loading your applications" />;
  if (state.kind === "error")
    return (
      <Alert tone="error" title="Your applications could not be loaded">
        {state.message}
      </Alert>
    );
  if (state.applications.length === 0)
    return (
      <EmptyState
        title="No applications yet"
        description="When you apply to a job, it appears here with exactly what you shared."
        action={<ButtonLink href={OPPORTUNITIES_PATH}>See open jobs</ButtonLink>}
      />
    );
  return (
    <ul className="flex flex-col gap-3" aria-label="Your applications">
      {state.applications.map((application) => (
        <li key={application.id}>
          <Card>
            <CardHeader className="flex-row items-start gap-3">
              <Avatar name={application.job.organization.name} decorative className="rounded-lg" />
              <div className="flex min-w-0 flex-col gap-0.5">
                <CardTitle as="h2">
                  <Link
                    href={`${APPLICATIONS_PATH}/${application.id}`}
                    className="hover:text-primary underline-offset-4 hover:underline"
                  >
                    {application.job.title}
                  </Link>
                </CardTitle>
                <JobLine application={application} />
              </div>
              <StatusBadge application={application} className="ms-auto" />
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <StageTracker application={application} />
              <Dates application={application} />
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}

export function ApplicationDetail({
  applicationId,
  justSubmitted = false,
}: {
  readonly applicationId: string;
  readonly justSubmitted?: boolean;
}) {
  const [state, setState] = useState<
    | { kind: "loading" }
    | { kind: "gone" }
    | { kind: "error"; message: string }
    | { kind: "ready"; application: Application }
  >({ kind: "loading" });
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(
    justSubmitted ? { tone: "success", text: "Your application was submitted." } : null,
  );

  useEffect(() => {
    let active = true;
    applicationsApi.get(applicationId).then(
      (application) => {
        if (active) setState({ kind: "ready", application });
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
  }, [applicationId]);

  if (state.kind === "loading") return <LoadingState label="Loading the application" />;
  if (state.kind === "gone")
    return (
      <NotFoundState
        headingLevel={1}
        title="Application not found"
        action={<ButtonLink href={APPLICATIONS_PATH}>Your applications</ButtonLink>}
      />
    );
  if (state.kind === "error")
    return (
      <Alert tone="error" title="The application could not be loaded">
        {state.message}
      </Alert>
    );
  const { application } = state;

  function withdraw() {
    setBusy(true);
    setNotice(null);
    applicationsApi.withdraw(application.id).then(
      (updated) => {
        setBusy(false);
        setState({ kind: "ready", application: updated });
        setNotice({ tone: "success", text: "Your application was withdrawn." });
      },
      (error: unknown) => {
        setBusy(false);
        setNotice({
          tone: "error",
          text:
            error instanceof ApiError
              ? (WITHDRAW_MESSAGES[error.code] ?? messageFor(error))
              : messageFor(error),
        });
        // The status changed elsewhere (for example the employer's decision): show it.
        if (error instanceof ApiError && error.code === "invalid_transition") {
          applicationsApi.get(application.id).then(
            (current) => {
              setState({ kind: "ready", application: current });
            },
            () => undefined,
          );
        }
      },
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={application.job.title}
        description={application.job.organization.name}
        breadcrumbs={[
          { label: "Applications", href: APPLICATIONS_PATH },
          { label: application.job.title },
        ]}
      />
      {notice && (
        <Alert tone={notice.tone} live="status">
          {notice.text}
        </Alert>
      )}
      <div className="flex flex-col gap-2">
        <StatusBadge application={application} />
        <JobLine application={application} />
        <Dates application={application} />
        {application.job_available && (
          <Link
            href={`${OPPORTUNITIES_PATH}/${application.job.id}`}
            className="text-body-sm underline underline-offset-4"
          >
            View the job
          </Link>
        )}
      </div>
      <Card>
        <CardHeader>
          <CardTitle as="h2">What you shared</CardTitle>
          <p className="text-body-sm text-muted-foreground">
            As submitted on {formatDate(application.submitted_at)}. Later profile changes do not
            change it.
          </p>
        </CardHeader>
        <CardContent>
          <SharedProfileView shared={application.shared} />
        </CardContent>
      </Card>
      {isActive(application.status) ? (
        <div className="flex flex-col gap-2">
          <Button
            variant="outline"
            className="self-start"
            disabled={busy}
            onClick={() => {
              setConfirming(true);
            }}
          >
            Withdraw application
          </Button>
          <p className="text-body-sm text-muted-foreground">
            Withdrawing cannot be undone, and you cannot apply to this job again.
          </p>
        </div>
      ) : (
        <p className="text-body-sm text-muted-foreground">
          {application.status === "withdrawn"
            ? "This application was withdrawn. A job can be applied to once."
            : "The employer did not select this application. A job can be applied to once."}
        </p>
      )}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        tone="destructive"
        title="Withdraw this application?"
        description="Your application will be marked as withdrawn. You cannot apply to this job again."
        confirmLabel="Withdraw"
        onConfirm={withdraw}
      />
    </div>
  );
}
