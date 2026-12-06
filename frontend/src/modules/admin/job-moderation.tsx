"use client";

/**
 * Job moderation (Package 6D). Authorized administrators (platform admin, MFA and the
 * `moderate_jobs` grant, all enforced by the backend on every request) find published
 * jobs, place a moderation hold with a required reason, and lift it. A hold hides the
 * job from candidates through the shared visibility rule; lifting restores visibility
 * only if every other rule still holds. Administrators without the grant see a notice
 * and no data. Contract: docs/package-6d/API_V1.md.
 */
import { useCallback, useEffect, useState, type SubmitEvent } from "react";
import {
  CandidateVisibilityBadge,
  JobStatusBadge,
  VerificationBadge,
} from "@/components/jobs/status-badges";
import { LoadError } from "@/components/states/load-error";
import { EmptyState, PermissionDeniedState } from "@/components/states/status-state";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { LoadingState } from "@/components/ui/loading";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/table";
import { api, ApiError } from "@/lib/api/client";
import { formatDate } from "@/lib/jobs/labels";

interface Person {
  readonly id: string;
  readonly full_name: string;
}

export interface Hold {
  readonly id: string;
  readonly reason: string;
  readonly placed_at: string;
  readonly placed_by: Person | null;
  readonly lifted_at: string | null;
  readonly lifted_by: Person | null;
}

export type Blocker =
  "job_draft" | "job_closed" | "job_expired" | "organization_unverified" | "organization_inactive";

export interface ModerationJob {
  readonly id: string;
  readonly title: string;
  readonly status: "draft" | "published" | "closed";
  readonly effective_status: "draft" | "published" | "closed" | "expired";
  readonly published_at: string | null;
  readonly expires_at: string | null;
  readonly organization: {
    readonly id: string;
    readonly name: string;
    readonly status: string;
    readonly verification_status: string;
  };
  readonly candidate_visible: boolean;
  readonly other_visibility_blockers: readonly Blocker[];
  readonly hold: Hold | null;
}

export interface ModerationJobDetail extends ModerationJob {
  readonly description: string;
  readonly employment_type: string;
  readonly workplace_type: string;
  readonly location_city: string;
  readonly location_country: string;
  readonly history: readonly Hold[];
}

export type HoldFilter = "any" | "held" | "not_held";

const BASE = "/admin/jobs";
export const REASON_MAX = 1000;

export const moderationApi = {
  list: (q: string, hold: HoldFilter) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (hold !== "any") params.set("hold", hold);
    const query = params.toString();
    return api.get<{ jobs: ModerationJob[]; truncated: boolean }>(
      query ? `${BASE}?${query}` : BASE,
    );
  },
  detail: (id: string) => api.get<ModerationJobDetail>(`${BASE}/${id}`),
  hold: (id: string, reason: string) =>
    api.post<ModerationJobDetail>(`${BASE}/${id}/hold`, { reason }),
  /** `holdId`: the hold the moderator reviewed; the backend refuses `409 hold_changed`
   * if the active hold is no longer that one (review fix 1). */
  lift: (id: string, holdId: string) =>
    api.post<ModerationJobDetail>(`${BASE}/${id}/lift`, { hold_id: holdId }),
};

export const BLOCKER_LABEL: Record<Blocker, string> = {
  job_draft: "the job is a draft",
  job_closed: "the employer closed the job",
  job_expired: "the closing date has passed",
  organization_unverified: "the organization is not verified",
  organization_inactive: "the organization is not active",
};

function isPermissionDenied(error: unknown): boolean {
  return error instanceof ApiError && error.code === "permission_denied";
}

export function errorText(error: unknown): string {
  if (!(error instanceof ApiError)) return "Something went wrong. Try again later.";
  if (error.code === "invalid_request") {
    const first = Object.values(error.fields).flat()[0];
    return typeof first === "string" ? first : error.message;
  }
  return error.message;
}

/** What a moderator needs to know about candidate visibility, in one sentence. */
export function visibilityText(job: ModerationJob): string {
  const others = job.other_visibility_blockers.map((b) => BLOCKER_LABEL[b]);
  if (job.candidate_visible) return "Visible to candidates.";
  if (job.hold) {
    return others.length === 0
      ? "Hidden by the moderation hold. Lifting it makes the job visible again."
      : `Hidden by the moderation hold. After lifting it stays hidden because ${others.join(" and ")}.`;
  }
  return `Not visible to candidates because ${others.join(" and ")}.`;
}

function VisibilityBadge({ job }: { readonly job: ModerationJob }) {
  return <CandidateVisibilityBadge visible={job.candidate_visible} held={job.hold !== null} />;
}

type Feedback = { tone: "success" | "error"; text: string } | null;

function SearchForm({
  initialQuery,
  initialHold,
  onSearch,
}: {
  readonly initialQuery: string;
  readonly initialHold: HoldFilter;
  readonly onSearch: (q: string, hold: HoldFilter) => void;
}) {
  const [q, setQ] = useState(initialQuery);
  const [hold, setHold] = useState<HoldFilter>(initialHold);
  return (
    <form
      role="search"
      aria-label="Find jobs"
      className="bg-muted/40 border-border flex flex-wrap items-end gap-3 rounded-(--card-radius) border p-3"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(q.trim(), hold);
      }}
    >
      <Field id="moderation-q" label="Job title or organization" className="min-w-64 flex-1">
        <Input
          id="moderation-q"
          type="search"
          value={q}
          maxLength={150}
          onChange={(e) => {
            setQ(e.target.value);
          }}
        />
      </Field>
      <Field id="moderation-hold" label="Moderation" className="w-48">
        <Select
          id="moderation-hold"
          value={hold}
          onChange={(e) => {
            setHold(e.target.value as HoldFilter);
          }}
        >
          <option value="any">All jobs</option>
          <option value="held">On hold</option>
          <option value="not_held">Not on hold</option>
        </Select>
      </Field>
      <Button type="submit" leadingIcon="search">
        Search
      </Button>
    </form>
  );
}

function HoldForm({
  busy,
  onHold,
}: {
  readonly busy: boolean;
  readonly onHold: (reason: string) => Promise<boolean>;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reason.trim()) {
      setError("Give a reason for the hold.");
      return;
    }
    setError(null);
    setConfirming(true);
  };
  return (
    <form className="flex flex-col gap-3" onSubmit={submit} noValidate>
      <Field
        id="hold-reason"
        label="Reason for the hold"
        description="Recorded in the audit log and shown only to moderators. Employers and candidates do not see it."
        error={error}
        required
      >
        <Textarea
          id="hold-reason"
          value={reason}
          maxLength={REASON_MAX}
          rows={3}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "hold-reason-error" : "hold-reason-description"}
          onChange={(e) => {
            setReason(e.target.value);
          }}
        />
      </Field>
      <div>
        <Button type="submit" variant="destructive" leadingIcon="pause-circle" disabled={busy}>
          Place hold
        </Button>
      </div>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        tone="destructive"
        title="Place this job on hold?"
        description="Candidates will no longer find the job or be able to apply. Existing applications are kept, and the employer sees that the job is on hold."
        confirmLabel="Place hold"
        onConfirm={() => {
          void onHold(reason.trim()).then((done) => {
            if (done) setReason("");
          });
        }}
      />
    </form>
  );
}

function LiftAction({
  job,
  busy,
  onLift,
}: {
  readonly job: ModerationJobDetail;
  readonly busy: boolean;
  readonly onLift: (holdId: string) => Promise<boolean>;
}) {
  // The hold shown when the moderator opened the dialog: the only one a confirmation
  // may lift, even if the detail changes underneath (review fix 1).
  const [reviewed, setReviewed] = useState<Hold | null>(null);
  const others = job.other_visibility_blockers.map((b) => BLOCKER_LABEL[b]);
  const visibility =
    others.length === 0
      ? "The job becomes visible to candidates again and can receive applications."
      : `The job stays hidden from candidates because ${others.join(" and ")}.`;
  return (
    <div>
      <Button
        variant="outline"
        disabled={busy}
        onClick={() => {
          setReviewed(job.hold);
        }}
      >
        Lift hold
      </Button>
      <ConfirmDialog
        open={reviewed !== null}
        onOpenChange={(open) => {
          if (!open) setReviewed(null);
        }}
        title="Lift the moderation hold?"
        description={
          reviewed
            ? `Hold placed ${formatDate(reviewed.placed_at)} for: “${reviewed.reason}”. ${visibility}`
            : visibility
        }
        confirmLabel="Lift hold"
        onConfirm={() => {
          if (reviewed) void onLift(reviewed.id);
        }}
      />
    </div>
  );
}

function HistoryList({ history }: { readonly history: readonly Hold[] }) {
  if (history.length === 0)
    return <p className="text-muted-foreground">This job has never been placed on hold.</p>;
  return (
    <ul
      aria-label="Moderation history"
      className="border-border flex flex-col gap-4 border-s-2 ps-4"
    >
      {history.map((h) => (
        <li
          key={h.id}
          className="before:bg-primary before:ring-card relative flex flex-col gap-0.5 before:absolute before:-start-[1.4rem] before:top-1.5 before:size-2.5 before:rounded-full before:ring-4"
        >
          <span className="font-medium">
            Held {formatDate(h.placed_at)} by {h.placed_by?.full_name ?? "an unknown user"}
          </span>
          <span className="text-body-sm">Reason: {h.reason}</span>
          <span className="text-body-sm text-muted-foreground">
            {h.lifted_at
              ? `Lifted ${formatDate(h.lifted_at)} by ${h.lifted_by?.full_name ?? "an unknown user"}`
              : "Still active"}
          </span>
        </li>
      ))}
    </ul>
  );
}

function DetailCard({
  job,
  busy,
  onHold,
  onLift,
  onClose,
}: {
  readonly job: ModerationJobDetail;
  readonly busy: boolean;
  readonly onHold: (reason: string) => Promise<boolean>;
  readonly onLift: (holdId: string) => Promise<boolean>;
  readonly onClose: () => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button variant="ghost" leadingIcon="chevron-left" onClick={onClose}>
          Back to results
        </Button>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle as="h2">{job.title}</CardTitle>
            <p className="flex flex-wrap items-center gap-2">
              <JobStatusBadge status={job.effective_status} />
              <VisibilityBadge job={job} />
            </p>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <p className="text-body-sm">{visibilityText(job)}</p>
            <dl className="text-body-sm grid gap-x-6 gap-y-2 sm:grid-cols-[max-content_1fr]">
              <dt className="text-muted-foreground">Organization</dt>
              <dd className="flex flex-wrap items-center gap-2">
                {job.organization.name}
                <VerificationBadge status={job.organization.verification_status} />
                {job.organization.status !== "active" && (
                  <span className="text-muted-foreground">(not active)</span>
                )}
              </dd>
              <dt className="text-muted-foreground">Published</dt>
              <dd>{formatDate(job.published_at)}</dd>
              <dt className="text-muted-foreground">Closing date</dt>
              <dd>{formatDate(job.expires_at)}</dd>
              <dt className="text-muted-foreground">Location</dt>
              <dd>{[job.location_city, job.location_country].filter(Boolean).join(", ") || "—"}</dd>
            </dl>
            <section
              aria-labelledby="job-description"
              className="border-border flex flex-col gap-2 border-t pt-4"
            >
              <h3 id="job-description" className="text-title-md">
                Description
              </h3>
              <p className="whitespace-pre-line">{job.description}</p>
            </section>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6 lg:sticky lg:top-6">
          <Card>
            <CardHeader>
              <CardTitle as="h2">Moderation</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {job.hold ? (
                <section aria-labelledby="active-hold" className="flex flex-col gap-3">
                  <h3 id="active-hold" className="text-title-md">
                    Active hold
                  </h3>
                  <p className="text-body-sm bg-warning-surface text-warning-surface-foreground border-warning-border rounded-(--card-radius) border p-3">
                    Placed {formatDate(job.hold.placed_at)} by{" "}
                    {job.hold.placed_by?.full_name ?? "an unknown user"}. Reason: {job.hold.reason}
                  </p>
                  <LiftAction key={job.hold.id} job={job} busy={busy} onLift={onLift} />
                </section>
              ) : job.status === "published" ? (
                <HoldForm key={job.id} busy={busy} onHold={onHold} />
              ) : (
                <p className="text-muted-foreground">Only published jobs can be placed on hold.</p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle as="h2">Moderation history</CardTitle>
            </CardHeader>
            <CardContent>
              <HistoryList history={job.history} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function JobModeration() {
  const [query, setQuery] = useState<{ q: string; hold: HoldFilter }>({ q: "", hold: "any" });
  const [rows, setRows] = useState<{ jobs: ModerationJob[]; truncated: boolean } | null>(null);
  const [selected, setSelected] = useState<ModerationJobDetail | null>(null);
  const [denied, setDenied] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [busy, setBusy] = useState(false);

  const fail = useCallback((error: unknown) => {
    if (isPermissionDenied(error)) setDenied(true);
    else setLoadError(errorText(error));
  }, []);

  const load = useCallback(() => {
    moderationApi.list(query.q, query.hold).then((result) => {
      setRows(result);
      setLoadError(null);
    }, fail);
  }, [query, fail]);
  useEffect(load, [load]);

  const open = (id: string) => {
    setFeedback(null);
    moderationApi.detail(id).then(setSelected, fail);
  };

  const run = async (
    jobId: string,
    work: () => Promise<ModerationJobDetail>,
    success: (job: ModerationJobDetail) => string,
  ): Promise<boolean> => {
    setBusy(true);
    setFeedback(null);
    try {
      const job = await work();
      setSelected(job);
      setFeedback({ tone: "success", text: success(job) });
      return true;
    } catch (error) {
      if (isPermissionDenied(error)) setDenied(true);
      else
        // Show the job as it is now (for example a hold changed by another moderator),
        // so the moderator reviews the current hold before confirming again.
        moderationApi.detail(jobId).then(setSelected, () => undefined);
      setFeedback({ tone: "error", text: errorText(error) });
      return false;
    } finally {
      setBusy(false);
      load();
    }
  };

  if (denied)
    return (
      <PermissionDeniedState
        title="Job moderation permission required"
        description="Job moderation needs the job-moderation permission, which platform operators grant to designated administrators."
      />
    );
  if (loadError)
    return (
      <LoadError
        title="Jobs could not be loaded"
        message={loadError}
        onRetry={() => {
          setLoadError(null);
          setRows(null);
          load();
        }}
      />
    );
  if (rows === null) return <LoadingState label="Loading jobs" />;

  return (
    <div className="flex flex-col gap-6">
      {feedback && (
        <Alert tone={feedback.tone} live={feedback.tone === "error" ? "alert" : "status"}>
          {feedback.text}
        </Alert>
      )}
      {selected ? (
        <DetailCard
          job={selected}
          busy={busy}
          onHold={(reason) =>
            run(
              selected.id,
              () => moderationApi.hold(selected.id, reason),
              () => "Hold placed. The job is hidden from candidates.",
            )
          }
          onLift={(holdId) =>
            run(
              selected.id,
              () => moderationApi.lift(selected.id, holdId),
              (job) =>
                job.candidate_visible
                  ? "Hold lifted. The job is visible to candidates again."
                  : "Hold lifted. The job stays hidden because another visibility rule applies.",
            )
          }
          onClose={() => {
            setSelected(null);
            setFeedback(null);
          }}
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle as="h2">Published and held jobs</CardTitle>
            <p className="text-body-sm text-muted-foreground">
              Find a job by title or organization, then open it to place or lift a hold.
            </p>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <SearchForm
              initialQuery={query.q}
              initialHold={query.hold}
              onSearch={(q, hold) => {
                setQuery({ q, hold });
              }}
            />
            {rows.truncated && (
              <Alert tone="info">
                Showing the 200 most recently published matches. Narrow the search to see others.
              </Alert>
            )}
            {rows.jobs.length === 0 ? (
              <EmptyState
                title="No jobs match"
                description="Try another title or organization, or choose All jobs."
              />
            ) : (
              <Table caption="Jobs for moderation" captionHidden stack>
                <TableHead>
                  <TableRow>
                    <TableHeaderCell>Job</TableHeaderCell>
                    <TableHeaderCell>Organization</TableHeaderCell>
                    <TableHeaderCell>Status</TableHeaderCell>
                    <TableHeaderCell>Closing date</TableHeaderCell>
                    <TableHeaderCell>Candidates</TableHeaderCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.jobs.map((job) => (
                    <TableRow key={job.id}>
                      <TableCell primary>
                        <button
                          type="button"
                          className="text-foreground hover:text-primary cursor-pointer text-start font-semibold underline-offset-4 hover:underline"
                          onClick={() => {
                            open(job.id);
                          }}
                        >
                          {job.title}
                        </button>
                      </TableCell>
                      <TableCell label="Organization">
                        <span className="flex items-center gap-2">
                          <Avatar
                            name={job.organization.name}
                            size="sm"
                            decorative
                            className="rounded-md max-sm:hidden"
                          />
                          <span>{job.organization.name}</span>
                          {job.organization.verification_status !== "verified" && (
                            <VerificationBadge status={job.organization.verification_status} />
                          )}
                        </span>
                      </TableCell>
                      <TableCell label="Status">
                        <JobStatusBadge status={job.effective_status} />
                      </TableCell>
                      <TableCell label="Closing date" className="whitespace-nowrap">
                        {formatDate(job.expires_at)}
                      </TableCell>
                      <TableCell label="Candidates">
                        <VisibilityBadge job={job} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
