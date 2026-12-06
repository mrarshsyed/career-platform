"use client";

/**
 * Organizations (Package 5A): manual employer verification by platform
 * administrators (DEC-5A-1, DEC-5A-2). Verifying records who and when; revoking
 * hides the organization's published jobs at once and pauses its applicant review.
 * Both are audited by the backend. Package 6A: the controls appear only for admins
 * holding the employer-verification permission (`permissions.verify_organizations`);
 * the backend enforces it regardless.
 *
 * Employer self-signup (LP-6): organizations' verification requests (website, trade
 * licence number, business contact) are listed first for review. Verifying approves
 * the request; declining closes it without verifying, and the organization may send
 * a new one. Request details reach only admins holding the permission.
 */
import { useCallback, useEffect, useState } from "react";
import { AccountStatusBadge, VerificationBadge } from "@/components/jobs/status-badges";
import { LoadError } from "@/components/states/load-error";
import { EmptyState } from "@/components/states/status-state";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/dialog";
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
import { api, ApiError } from "@/lib/api/client";
import { formatDate } from "@/lib/jobs/labels";

export interface VerificationRequestSummary {
  readonly id: string;
  readonly state: "pending" | "approved" | "declined";
  readonly submitted_at: string;
  /** Present only for admins holding the employer-verification permission. */
  readonly website?: string;
  readonly trade_licence_number?: string;
  readonly contact_name?: string;
  readonly contact_email?: string;
  readonly contact_phone?: string;
}

type Action = "verify" | "revoke" | "decline";

export interface AdminOrganization {
  readonly id: string;
  readonly name: string;
  readonly slug: string;
  readonly status: "active" | "suspended";
  readonly member_count: number;
  readonly verification_status: "unverified" | "verified";
  readonly verified_at: string | null;
  readonly verified_by: { readonly id: string; readonly full_name: string } | null;
  readonly created_at: string;
  readonly verification_request: VerificationRequestSummary | null;
}

export interface AdminOrganizationList {
  readonly organizations: AdminOrganization[];
  readonly pending_requests: number;
  readonly permissions: { readonly verify_organizations: boolean };
}

export const adminApi = {
  organizations: () => api.get<AdminOrganizationList>("/admin/organizations"),
  /**
   * `requestId` is the verification request shown in the confirmation dialog: required
   * to decline, the approved request when verifying, or null for a manual verification
   * of an organization that had no pending request. The backend answers 409
   * `stale_request` if the pending request is no longer that one.
   */
  setVerification: (id: string, action: Action, requestId: string | null = null) =>
    api.post<AdminOrganization>(
      `/admin/organizations/${id}/verification`,
      action === "revoke" ? { action } : { action, request_id: requestId },
    ),
};

function message(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "invalid_transition" || error.code === "stale_request")
      return `${error.message} The list was refreshed.`;
    return error.message;
  }
  return "Something went wrong. Try again later.";
}

type Pending = { org: AdminOrganization; action: Action } | null;

const CONFIRM = {
  verify: {
    title: (name: string) => `Verify ${name}?`,
    description:
      "Confirm that you have checked this organization manually. Its owners and admins will be able to publish jobs. Your name and the time are recorded.",
    label: "Verify organization",
  },
  revoke: {
    title: (name: string) => `Revoke verification for ${name}?`,
    description:
      "Its published jobs stop being visible immediately and its owners and admins can no longer review applicants until it is verified again. Drafts and applications are kept.",
    label: "Revoke verification",
  },
  decline: {
    title: (name: string) => `Decline the verification request from ${name}?`,
    description:
      "The organization stays unverified and cannot publish jobs. Its owners and admins can correct the details and send a new request. Your name and the time are recorded.",
    label: "Decline request",
  },
} as const;

const DONE = {
  verify: (name: string) => `${name} is verified and can publish jobs.`,
  revoke: (name: string) =>
    `Verification revoked for ${name}. Its jobs are no longer visible and its applicant review is paused.`,
  decline: (name: string) =>
    `The request from ${name} was declined. It stays unverified and may send a new request.`,
} as const;

function isPending(org: AdminOrganization): boolean {
  return org.verification_request?.state === "pending";
}

export function OrganizationVerification() {
  const [rows, setRows] = useState<AdminOrganization[] | null>(null);
  const [canVerify, setCanVerify] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; text: string } | null>(
    null,
  );
  const [pending, setPending] = useState<Pending>(null);
  const [waiting, setWaiting] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(() => {
    adminApi.organizations().then(
      (body) => {
        setRows(body.organizations);
        setCanVerify(body.permissions.verify_organizations);
        setWaiting(body.pending_requests);
        setLoadError(null);
      },
      (error: unknown) => {
        setLoadError(message(error));
      },
    );
  }, []);
  useEffect(load, [load]);

  const apply = (org: AdminOrganization, action: Action) => {
    setBusy(org.id);
    setFeedback(null);
    // The request this decision answers is the one the dialog showed (the row as it was
    // when the dialog opened), never whatever is pending by the time it arrives.
    const shown = isPending(org) ? (org.verification_request?.id ?? null) : null;
    adminApi.setVerification(org.id, action, shown).then(
      (updated) => {
        setBusy(null);
        setRows((current) => current?.map((r) => (r.id === updated.id ? updated : r)) ?? null);
        if (isPending(org) && !isPending(updated)) setWaiting((n) => Math.max(0, n - 1));
        setFeedback({ tone: "success", text: DONE[action](updated.name) });
      },
      (error: unknown) => {
        setBusy(null);
        setFeedback({ tone: "error", text: message(error) });
        load();
      },
    );
  };

  if (loadError)
    return (
      <LoadError
        title="Organizations could not be loaded"
        message={loadError}
        onRetry={() => {
          setLoadError(null);
          setRows(null);
          load();
        }}
      />
    );
  if (!rows) return <LoadingState label="Loading organizations" />;
  if (rows.length === 0)
    return <EmptyState title="No organizations" description="No employer is provisioned yet." />;

  const verifiedCount = rows.filter((r) => r.verification_status === "verified").length;
  const requests = rows.filter(isPending);
  return (
    <div className="flex flex-col gap-6">
      <StatTiles
        label="Organization summary"
        scope={{
          shown: rows.length,
          noun: { one: "organization", many: "organizations" },
        }}
        items={[
          { label: "Organizations shown", value: rows.length, icon: "building", tone: "primary" },
          { label: "Verified", value: verifiedCount, icon: "check-circle", tone: "success" },
          {
            label: "Awaiting verification",
            value: rows.length - verifiedCount,
            icon: "shield",
            tone: "warning",
          },
          {
            label: "Suspended",
            value: rows.filter((r) => r.status !== "active").length,
            icon: "pause-circle",
            tone: "neutral",
          },
        ]}
      />
      {!canVerify && (
        <Alert tone="info" title="View only">
          Verifying or revoking an organization needs the employer-verification permission, which
          platform operators grant to designated administrators.
        </Alert>
      )}
      {feedback && (
        <Alert tone={feedback.tone} live={feedback.tone === "error" ? "alert" : "status"}>
          {feedback.text}
        </Alert>
      )}
      <section aria-labelledby="verification-requests" className="flex flex-col gap-3">
        <h2 id="verification-requests" className="text-h4 text-foreground">
          Verification requests awaiting review
        </h2>
        {waiting === 0 ? (
          <p className="text-body-sm text-muted-foreground">No request is waiting for review.</p>
        ) : !canVerify ? (
          <p className="text-body-sm text-muted-foreground">
            {waiting === 1 ? "1 request is" : `${String(waiting)} requests are`} waiting. Their
            details are shown only to administrators with the employer-verification permission.
          </p>
        ) : (
          <ul className="grid gap-3 lg:grid-cols-2" aria-label="Requests awaiting review">
            {requests.map((org) => (
              <li key={org.id}>
                <RequestCard
                  org={org}
                  busy={busy === org.id}
                  onAction={(action) => {
                    setPending({ org, action });
                  }}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
      <Table caption="Employer organizations" stack>
        <TableHead>
          <TableRow>
            <TableHeaderCell>Organization</TableHeaderCell>
            <TableHeaderCell>Account</TableHeaderCell>
            <TableHeaderCell>Members</TableHeaderCell>
            <TableHeaderCell>Verification</TableHeaderCell>
            <TableHeaderCell>Verified by</TableHeaderCell>
            {canVerify && <TableHeaderCell>Action</TableHeaderCell>}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((org) => {
            const verified = org.verification_status === "verified";
            return (
              <TableRow key={org.id}>
                <TableCell primary>
                  <span className="flex items-center gap-3">
                    <Avatar name={org.name} size="md" decorative className="rounded-lg" />
                    <span className="flex min-w-0 flex-col">
                      <span className="font-semibold">{org.name}</span>
                      <span className="text-body-sm text-muted-foreground">{org.slug}</span>
                    </span>
                  </span>
                </TableCell>
                <TableCell label="Account">
                  <AccountStatusBadge status={org.status} />
                </TableCell>
                <TableCell label="Members" className="tabular-nums">
                  {org.member_count}
                </TableCell>
                <TableCell label="Verification">
                  <span className="flex flex-col items-start gap-1">
                    <VerificationBadge status={org.verification_status} />
                    {isPending(org) && <Badge tone="info">Request waiting</Badge>}
                  </span>
                </TableCell>
                <TableCell label="Verified by">
                  {org.verified_by ? (
                    <span className="flex flex-col">
                      <span>{org.verified_by.full_name}</span>
                      <span className="text-body-sm text-muted-foreground">
                        {formatDate(org.verified_at)}
                      </span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">Not yet</span>
                  )}
                </TableCell>
                {canVerify && (
                  <TableCell label="Action">
                    <Button
                      size="sm"
                      variant={verified ? "outline" : "primary"}
                      leadingIcon={verified ? undefined : "check"}
                      disabled={busy === org.id}
                      aria-label={`${verified ? "Revoke verification for" : "Verify"} ${org.name}`}
                      onClick={() => {
                        setPending({ org, action: verified ? "revoke" : "verify" });
                      }}
                    >
                      {verified ? "Revoke" : "Verify"}
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
        tone={pending && pending.action !== "verify" ? "destructive" : "default"}
        title={CONFIRM[pending?.action ?? "verify"].title(pending?.org.name ?? "")}
        description={CONFIRM[pending?.action ?? "verify"].description}
        confirmLabel={CONFIRM[pending?.action ?? "verify"].label}
        onConfirm={() => {
          if (pending) apply(pending.org, pending.action);
        }}
      >
        {pending && (
          <dl className="bg-muted/50 text-body-sm grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1 rounded-(--card-radius) p-3">
            <dt className="text-muted-foreground">Organization</dt>
            <dd className="font-medium">{pending.org.name}</dd>
            <dt className="text-muted-foreground">Identifier</dt>
            <dd>{pending.org.slug}</dd>
            <dt className="text-muted-foreground">Members</dt>
            <dd>{pending.org.member_count}</dd>
            <dt className="text-muted-foreground">Created</dt>
            <dd>{formatDate(pending.org.created_at)}</dd>
          </dl>
        )}
      </ConfirmDialog>
    </div>
  );
}

/** One request awaiting review: the details a reviewer checks by hand. */
function RequestCard({
  org,
  busy,
  onAction,
}: {
  readonly org: AdminOrganization;
  readonly busy: boolean;
  readonly onAction: (action: "verify" | "decline") => void;
}) {
  const request = org.verification_request;
  if (!request) return null;
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle as="h3">{org.name}</CardTitle>
        <p className="text-body-sm text-muted-foreground">
          {org.slug} · requested {formatDate(request.submitted_at)}
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <dl className="text-body-sm grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1">
          <dt className="text-muted-foreground">Website</dt>
          {/* Shown as text, not a link: it is unverified input from the applicant. */}
          <dd className="break-all">{request.website}</dd>
          <dt className="text-muted-foreground">Trade licence</dt>
          <dd>{request.trade_licence_number}</dd>
          <dt className="text-muted-foreground">Contact</dt>
          <dd>{request.contact_name}</dd>
          <dt className="text-muted-foreground">Contact email</dt>
          <dd className="break-all">{request.contact_email}</dd>
          <dt className="text-muted-foreground">Contact phone</dt>
          <dd>{request.contact_phone}</dd>
        </dl>
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="primary"
            leadingIcon="check"
            disabled={busy}
            aria-label={`Approve and verify ${org.name}`}
            onClick={() => {
              onAction("verify");
            }}
          >
            Approve and verify
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={busy}
            aria-label={`Decline the request from ${org.name}`}
            onClick={() => {
              onAction("decline");
            }}
          >
            Decline
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
