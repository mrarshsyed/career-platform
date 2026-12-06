"use client";

/**
 * One employer job (Package 5A): edit, publish and close, following the transitions
 * in docs/package-5a/README.md. Owners and admins also get a link to the job's
 * applicants (Package 5C). The backend enforces every rule again; this screen
 * only shows what the caller's role and the job's state allow.
 */
import Link from "next/link";
import { useCallback, useEffect, useState, type SubmitEvent, type ReactNode } from "react";
import { CandidateVisibilityBadge } from "@/components/jobs/status-badges";
import { LoadError } from "@/components/states/load-error";
import { NotFoundState } from "@/components/states/status-state";
import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/dialog";
import { describedBy, Field, Input, Select, Textarea } from "@/components/ui/field";
import { LoadingState } from "@/components/ui/loading";
import { PageHeader } from "@/components/ui/page-header";
import { ApiError } from "@/lib/api/client";
import {
  EMPLOYMENT_TYPE_LABEL,
  formatDate,
  fromDateInput,
  toDateInput,
  WORKPLACE_TYPE_LABEL,
} from "@/lib/jobs/labels";
import { fieldErrors, messageFor } from "./errors";
import { JOBS_PATH, StatusBadge, VerificationNotice } from "./job-list";
import {
  FIELD_LABEL,
  jobsApi,
  type EmployerJob,
  type JobFields,
  type JobOptions,
  type JobsContext,
} from "./jobs-api";

type Form = Record<keyof JobFields, string>;

function toForm(job: EmployerJob): Form {
  return {
    title: job.title,
    description: job.description,
    employment_type: job.employment_type,
    workplace_type: job.workplace_type,
    location_city: job.location_city,
    location_country: job.location_country,
    salary_min: job.salary_min ?? "",
    salary_max: job.salary_max ?? "",
    salary_currency: job.salary_currency,
    salary_period: job.salary_period,
    internal_reference: job.internal_reference,
    expires_at: toDateInput(job.expires_at),
  };
}

function fromForm(form: Form): JobFields {
  return {
    ...form,
    salary_min: form.salary_min.trim() || null,
    salary_max: form.salary_max.trim() || null,
    expires_at: fromDateInput(form.expires_at),
  };
}

function isoDate(daysAhead: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysAhead);
  return date.toISOString().slice(0, 10);
}

type Load =
  | { kind: "loading" }
  | { kind: "missing" }
  | { kind: "error"; message: string }
  | { kind: "ready"; context: JobsContext; options: JobOptions; job: EmployerJob };

export function JobEditor({ jobId }: { readonly jobId: string }) {
  const [load, setLoad] = useState<Load>({ kind: "loading" });
  // Survives the remount after a reload, so a stale-revision explanation stays visible.
  const [notice, setNotice] = useState<string | null>(null);

  const fetchAll = useCallback(() => {
    Promise.all([jobsApi.list(), jobsApi.options(), jobsApi.get(jobId)]).then(
      ([context, options, job]) => {
        setLoad({ kind: "ready", context, options, job });
      },
      (error: unknown) => {
        if (error instanceof ApiError && error.status === 404) setLoad({ kind: "missing" });
        else setLoad({ kind: "error", message: messageFor(error) });
      },
    );
  }, [jobId]);
  useEffect(fetchAll, [fetchAll]);

  if (load.kind === "loading") return <LoadingState label="Loading the job" />;
  if (load.kind === "missing")
    return (
      <NotFoundState
        headingLevel={1}
        title="Job not found"
        description="This job does not exist in your organization."
      />
    );
  if (load.kind === "error")
    return (
      <LoadError
        headingLevel={1}
        title="The job could not be loaded"
        message={load.message}
        onRetry={() => {
          setLoad({ kind: "loading" });
          fetchAll();
        }}
      />
    );
  return (
    <Editor
      key={`${load.job.id}:${String(load.job.revision)}`}
      context={load.context}
      options={load.options}
      initial={load.job}
      notice={notice}
      reload={(why: string) => {
        setNotice(why);
        fetchAll();
      }}
    />
  );
}

function Editor({
  context,
  options,
  initial,
  notice,
  reload,
}: {
  readonly context: JobsContext;
  readonly options: JobOptions;
  readonly initial: EmployerJob;
  readonly notice: string | null;
  readonly reload: (why: string) => void;
}) {
  const [job, setJob] = useState(initial);
  const [form, setForm] = useState<Form>(() => toForm(initial));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(
    notice ? { tone: "error", text: notice } : null,
  );
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<"publish" | "close" | null>(null);

  const { permissions } = context;
  const verified = context.organization.verification_status === "verified";
  const editable =
    (job.status === "draft" && permissions.edit_draft) ||
    (job.status === "published" && permissions.edit_published);
  const dirty = JSON.stringify(form) !== JSON.stringify(toForm(job));

  const run = (action: () => Promise<EmployerJob>, success: string) => {
    setBusy(true);
    setMessage(null);
    setErrors({});
    action().then(
      (updated) => {
        setBusy(false);
        setJob(updated);
        setForm(toForm(updated));
        setMessage({ tone: "success", text: success });
      },
      (error: unknown) => {
        setBusy(false);
        setErrors(fieldErrors(error));
        setMessage({ tone: "error", text: messageFor(error) });
        if (error instanceof ApiError && error.code === "stale_revision") reload(messageFor(error));
      },
    );
  };

  const save = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    run(() => jobsApi.update(job.id, job.revision, fromForm(form)), "Changes saved.");
  };

  const set = (name: keyof Form) => (value: string) => {
    setForm((current) => ({ ...current, [name]: value }));
  };

  const control = (name: keyof Form, render: (props: ControlProps) => ReactNode) => {
    const id = `job-${name}`;
    const error = errors[name];
    return render({
      id,
      value: form[name],
      disabled: !editable || busy,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": describedBy(id, { error }),
      onChange: (e: { target: { value: string } }) => {
        set(name)(e.target.value);
      },
    });
  };

  const field = (
    name: keyof Form,
    children: ReactNode,
    extra?: { required?: boolean; description?: string; className?: string },
  ) => (
    <Field
      id={`job-${name}`}
      label={FIELD_LABEL[name]}
      error={errors[name]}
      required={extra?.required}
      description={extra?.description}
      className={extra?.className}
    >
      {children}
    </Field>
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={job.title}
        breadcrumbs={[
          { label: "Employer", href: "/employer" },
          { label: "Jobs", href: JOBS_PATH },
          { label: job.title },
        ]}
        icon="briefcase"
        meta={
          <>
            <StatusBadge status={job.effective_status} />
            <CandidateVisibilityBadge visible={job.visible} held={!!job.moderation_hold} />
          </>
        }
        description={visibilityText(job)}
        actions={
          job.status !== "draft" && permissions.view_applicants ? (
            <ButtonLink href={`${JOBS_PATH}/${job.id}/applicants`} leadingIcon="users">
              Applicants
            </ButtonLink>
          ) : undefined
        }
      />
      {job.status === "draft" && <VerificationNotice verified={verified} />}
      {job.moderation_hold && (
        <Alert tone="warning" title="On hold by platform moderation">
          Since {formatDate(job.moderation_hold.held_at)} this job is hidden from candidates and
          cannot receive new applications. Your edits are saved but do not lift the hold; existing
          applicants keep their applications.
        </Alert>
      )}
      {message && (
        <Alert tone={message.tone} live={message.tone === "error" ? "alert" : "status"}>
          {message.text}
        </Alert>
      )}

      <form
        onSubmit={save}
        className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]"
        noValidate
      >
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle as="h2">Job details</CardTitle>
              <p className="text-body-sm text-muted-foreground">
                What candidates see when they find and open the job.
              </p>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              {field(
                "title",
                control("title", (p) => <Input {...p} maxLength={150} />),
                { required: true, className: "md:col-span-2" },
              )}
              {field(
                "description",
                control("description", (p) => <Textarea {...p} rows={8} maxLength={10000} />),
                {
                  required: true,
                  description: "At least 50 characters. Shown to candidates.",
                  className: "md:col-span-2",
                },
              )}
              {field(
                "employment_type",
                control("employment_type", (p) => (
                  <Select {...p}>
                    <option value="">Choose…</option>
                    {Object.entries(EMPLOYMENT_TYPE_LABEL).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                )),
                { required: true },
              )}
              {field(
                "workplace_type",
                control("workplace_type", (p) => (
                  <Select {...p}>
                    <option value="">Choose…</option>
                    {Object.entries(WORKPLACE_TYPE_LABEL).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                )),
                { required: true },
              )}
              {field(
                "location_city",
                control("location_city", (p) => <Input {...p} maxLength={100} />),
              )}
              {field(
                "location_country",
                control("location_country", (p) => (
                  <Select {...p}>
                    <option value="">Choose…</option>
                    {options.countries.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name}
                      </option>
                    ))}
                  </Select>
                )),
                { required: true },
              )}
              {field(
                "expires_at",
                control("expires_at", (p) => (
                  <Input {...p} type="date" min={isoDate(1)} max={isoDate(89)} />
                )),
                {
                  required: true,
                  description:
                    "The job stops being visible at the end of this day (UTC). Within 90 days.",
                },
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle as="h2">Salary (optional)</CardTitle>
              <p className="text-body-sm text-muted-foreground">
                Shown to candidates when you give a range.
              </p>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              {field(
                "salary_min",
                control("salary_min", (p) => <Input {...p} inputMode="decimal" />),
              )}
              {field(
                "salary_max",
                control("salary_max", (p) => <Input {...p} inputMode="decimal" />),
              )}
              {field(
                "salary_currency",
                control("salary_currency", (p) => (
                  <Select {...p}>
                    <option value="">Choose…</option>
                    {options.currencies.map((c) => (
                      <option key={c.code} value={c.code}>
                        {`${c.code} · ${c.name}`}
                      </option>
                    ))}
                  </Select>
                )),
              )}
              {field(
                "salary_period",
                control("salary_period", (p) => (
                  <Select {...p}>
                    <option value="">Choose…</option>
                    <option value="monthly">Monthly</option>
                    <option value="annual">Annual</option>
                  </Select>
                )),
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle as="h2">Internal</CardTitle>
            </CardHeader>
            <CardContent>
              {field(
                "internal_reference",
                control("internal_reference", (p) => <Input {...p} maxLength={64} />),
                { description: "Visible to your organization only, never to candidates." },
              )}
            </CardContent>
          </Card>
        </div>

        <aside aria-label="Publishing" className="lg:sticky lg:top-6">
          <Card>
            <CardHeader>
              <CardTitle as="h2">Publishing</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <dl className="text-body-sm grid grid-cols-[max-content_1fr] gap-x-4 gap-y-2">
                <dt className="text-muted-foreground">Status</dt>
                <dd>
                  <StatusBadge status={job.effective_status} />
                </dd>
                <dt className="text-muted-foreground">Closing date</dt>
                <dd>{formatDate(job.expires_at)}</dd>
                {job.published_at && (
                  <>
                    <dt className="text-muted-foreground">Published</dt>
                    <dd>{formatDate(job.published_at)}</dd>
                  </>
                )}
                <dt className="text-muted-foreground">Last updated</dt>
                <dd>{formatDate(job.updated_at)}</dd>
              </dl>

              {job.status === "draft" && job.missing_for_publish.length > 0 && (
                <Alert tone="info" title="Needed before publishing">
                  {job.missing_for_publish.map((name) => FIELD_LABEL[name] ?? name).join(", ")}
                </Alert>
              )}

              <div className="border-border flex flex-col gap-2 border-t pt-4">
                {editable && (
                  <Button type="submit" disabled={busy || !dirty}>
                    {job.status === "draft" ? "Save draft" : "Save changes"}
                  </Button>
                )}
                {job.status === "draft" && permissions.publish && (
                  <Button
                    variant={editable ? "outline" : "primary"}
                    leadingIcon="rocket"
                    disabled={busy || dirty || !verified}
                    onClick={() => {
                      setConfirm("publish");
                    }}
                  >
                    Publish
                  </Button>
                )}
                {job.status !== "closed" && permissions.close && (
                  <Button
                    variant="destructive"
                    disabled={busy}
                    onClick={() => {
                      setConfirm("close");
                    }}
                  >
                    {job.status === "draft" ? "Discard draft" : "Close job"}
                  </Button>
                )}
              </div>
              {job.status === "draft" && permissions.publish && dirty && (
                <p className="text-body-sm text-muted-foreground">
                  Save your changes before publishing.
                </p>
              )}
              {!permissions.publish && job.status === "draft" && (
                <p className="text-body-sm text-muted-foreground">
                  An owner or admin of your organization publishes jobs.
                </p>
              )}
              {job.status !== "draft" && permissions.applicant_review_paused && (
                <p className="text-body-sm text-muted-foreground">
                  Applicant review is paused until your organization is verified again.
                </p>
              )}
              <Link
                href={JOBS_PATH}
                className="text-primary text-body-sm self-start underline-offset-4 hover:underline"
              >
                Back to jobs
              </Link>
            </CardContent>
          </Card>
        </aside>
      </form>

      <ConfirmDialog
        open={confirm === "publish"}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
        title="Publish this job?"
        description={`Candidates will see it until ${formatDate(job.expires_at)}.`}
        confirmLabel="Publish"
        tone="default"
        onConfirm={() => {
          run(() => jobsApi.publish(job.id, job.revision), "Job published.");
        }}
      />
      <ConfirmDialog
        open={confirm === "close"}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
        tone="destructive"
        title={job.status === "draft" ? "Discard this draft?" : "Close this job?"}
        description="Candidates will no longer see it. A closed job cannot be reopened."
        confirmLabel={job.status === "draft" ? "Discard draft" : "Close job"}
        onConfirm={() => {
          run(() => jobsApi.close(job.id, job.revision), "Job closed.");
        }}
      />
    </div>
  );
}

interface ControlProps {
  readonly id: string;
  readonly value: string;
  readonly disabled: boolean;
  readonly "aria-invalid": true | undefined;
  readonly "aria-describedby": string | undefined;
  readonly onChange: (e: { target: { value: string } }) => void;
}

function visibilityText(job: EmployerJob): string {
  if (job.moderation_hold) return "On hold by platform moderation: not visible to candidates.";
  switch (job.effective_status) {
    case "draft":
      return "Draft: not visible to candidates.";
    case "published":
      return job.visible
        ? `Visible to candidates until ${formatDate(job.expires_at)}.`
        : "Published, but not visible while your organization is not verified.";
    case "expired":
      return `Expired on ${formatDate(job.expires_at)}: no longer visible. Set a new closing date to show it again, or close it.`;
    case "closed":
      return `Closed on ${formatDate(job.closed_at)}: no longer visible.`;
  }
}
