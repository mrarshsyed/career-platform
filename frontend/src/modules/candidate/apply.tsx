"use client";

/**
 * Apply to a visible job (Package 5B). The review step shows the complete data that
 * will be shared, built by the same backend function that stores the snapshot. The
 * candidate must confirm before submitting; the submission carries the profile and
 * job revisions that were reviewed, so a profile changed in another tab
 * (`stale_revision`) or a job edited by the employer (`job_changed`) is refused. The
 * review then reloads, keeps the cover note and clears the confirmation, so the
 * candidate reviews and confirms again instead of applying to something unseen.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type SubmitEvent } from "react";
import { NotFoundState } from "@/components/states/status-state";
import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/choice";
import { describedBy, Field, Textarea } from "@/components/ui/field";
import { LoadingState } from "@/components/ui/loading";
import { PageHeader } from "@/components/ui/page-header";
import { ApiError } from "@/lib/api/client";
import {
  applicationsApi,
  existingApplicationId,
  type ApplicationPreview,
} from "./applications-api";
import { messageFor } from "./errors";
import { APPLICATIONS_PATH, Facts, OPPORTUNITIES_PATH } from "./opportunities";
import { SECTION_LABEL, SharedProfileView } from "@/components/applications/shared-profile";

export const COVER_NOTE_MAX = 2000;

const APPLY_MESSAGES: Record<string, string> = {
  stale_revision:
    "Your profile changed after this review was loaded. We reloaded what will be shared: check it and submit again.",
  job_changed:
    "The employer changed this job after this review was loaded. We reloaded the job and what will be shared: review them and confirm again. Your cover note is kept.",
  profile_incomplete: "Add your full name to your profile before applying.",
  throttled: "Too many applications in a short time. Wait a while and try again.",
};

type State =
  | { kind: "loading" }
  | { kind: "gone" }
  | { kind: "error"; message: string }
  | { kind: "ready"; preview: ApplicationPreview };

export function ApplyReview({ jobId }: { readonly jobId: string }) {
  const router = useRouter();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [coverNote, setCoverNote] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const load = useCallback(
    (onDone?: () => void) => {
      applicationsApi.preview(jobId).then(
        (preview) => {
          setState({ kind: "ready", preview });
          onDone?.();
        },
        (error: unknown) => {
          if (error instanceof ApiError && error.status === 404) setState({ kind: "gone" });
          else setState({ kind: "error", message: messageFor(error) });
        },
      );
    },
    [jobId],
  );

  useEffect(() => {
    load();
  }, [load]);

  if (state.kind === "loading") return <LoadingState label="Loading what you will share" />;
  if (state.kind === "gone") return <JobGone />;
  if (state.kind === "error")
    return (
      <Alert tone="error" title="The application could not be prepared">
        {state.message}
      </Alert>
    );

  const { preview } = state;
  const { job } = preview;
  const header = (
    <PageHeader
      title={`Apply: ${job.title}`}
      description={job.organization.name}
      breadcrumbs={[
        { label: "Opportunities", href: OPPORTUNITIES_PATH },
        { label: job.title, href: `${OPPORTUNITIES_PATH}/${job.id}` },
        { label: "Apply" },
      ]}
    />
  );

  if (preview.existing_application) {
    return (
      <div className="flex flex-col gap-6">
        {header}
        <Alert tone="info" title="You have already applied to this job">
          <Link
            href={`${APPLICATIONS_PATH}/${preview.existing_application.id}`}
            className="underline underline-offset-4"
          >
            View your application
          </Link>
        </Alert>
      </div>
    );
  }

  const noName = !preview.shared.contact.full_name;
  const noteTooLong = coverNote.length > COVER_NOTE_MAX;

  function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!confirmed || submitting || noteTooLong) return;
    setSubmitting(true);
    setProblem(null);
    const reviewed = {
      profileRevision: preview.profile_revision,
      jobRevision: preview.job_revision,
    };
    applicationsApi.submit(jobId, reviewed, coverNote.trim()).then(
      (application) => {
        router.push(`${APPLICATIONS_PATH}/${application.id}?submitted=1`);
      },
      (error: unknown) => {
        setSubmitting(false);
        const existing = existingApplicationId(error);
        if (existing) {
          router.push(`${APPLICATIONS_PATH}/${existing}`);
          return;
        }
        if (error instanceof ApiError && error.status === 404) {
          setState({ kind: "gone" });
          return;
        }
        if (
          error instanceof ApiError &&
          (error.code === "stale_revision" || error.code === "job_changed")
        ) {
          setConfirmed(false);
          load();
        }
        setProblem(
          error instanceof ApiError
            ? (APPLY_MESSAGES[error.code] ?? messageFor(error))
            : messageFor(error),
        );
      },
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {header}
      <Facts job={job} />
      <Alert tone="info" title="Review before you apply">
        {job.organization.name} will receive exactly the information below, as it is now. Later
        changes to your profile will not change this application. Your preferences, salary
        expectation, job-search status, career direction and CV files are not shared.
      </Alert>
      <Card>
        <CardHeader>
          <CardTitle as="h2">What will be shared</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {preview.missing.length > 0 && (
            <p className="text-body-sm text-muted-foreground">
              Empty in your profile and shared as empty:{" "}
              {preview.missing.map((m) => SECTION_LABEL[m] ?? m).join(", ")}.{" "}
              <Link href="/career/profile" className="underline underline-offset-4">
                Edit your profile
              </Link>
            </p>
          )}
          <SharedProfileView shared={{ ...preview.shared, cover_note: "" }} />
        </CardContent>
      </Card>
      <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
        <Field
          id="cover-note"
          label="Cover note (optional)"
          description={`Shared with the application. Up to ${String(COVER_NOTE_MAX)} characters.`}
          error={noteTooLong ? `Use at most ${String(COVER_NOTE_MAX)} characters.` : undefined}
        >
          <Textarea
            id="cover-note"
            rows={5}
            value={coverNote}
            aria-describedby={describedBy("cover-note", { description: true, error: noteTooLong })}
            aria-invalid={noteTooLong || undefined}
            onChange={(event) => {
              setCoverNote(event.target.value);
            }}
          />
        </Field>
        <Checkbox
          label="I have reviewed the information above and want to share it with this employer."
          checked={confirmed}
          disabled={noName}
          onChange={(event) => {
            setConfirmed(event.target.checked);
          }}
        />
        {noName && (
          <Alert tone="warning">
            Add your full name to your{" "}
            <Link href="/career/profile" className="underline underline-offset-4">
              profile
            </Link>{" "}
            before applying.
          </Alert>
        )}
        {problem && (
          <Alert tone="error" title="The application was not submitted" live="alert">
            {problem}
          </Alert>
        )}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={!confirmed || submitting || noteTooLong || noName}>
            {submitting ? "Submitting…" : "Submit application"}
          </Button>
          <ButtonLink variant="outline" href={`${OPPORTUNITIES_PATH}/${job.id}`}>
            Cancel
          </ButtonLink>
        </div>
      </form>
    </div>
  );
}

function JobGone() {
  return (
    <NotFoundState
      headingLevel={1}
      title="This job is not available"
      description="It may have closed, reached its closing date or been removed by the employer. No application was submitted."
      action={<ButtonLink href={OPPORTUNITIES_PATH}>See open jobs</ButtonLink>}
    />
  );
}
