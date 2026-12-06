"use client";

/**
 * Organizations (Package 5A): manual employer verification by platform
 * administrators (DEC-5A-1, DEC-5A-2). Verifying records who and when; revoking
 * hides the organization's published jobs at once and pauses its applicant review.
 * Both are audited by the backend. Package 6A: the controls appear only for admins
 * holding the employer-verification permission (`permissions.verify_organizations`);
 * the backend enforces it regardless.
 */
import { useCallback, useEffect, useState } from "react";
import { AccountStatusBadge, VerificationBadge } from "@/components/jobs/status-badges";
import { LoadError } from "@/components/states/load-error";
import { EmptyState } from "@/components/states/status-state";
import { Alert } from "@/components/ui/alert";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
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
}

export interface AdminOrganizationList {
  readonly organizations: AdminOrganization[];
  readonly permissions: { readonly verify_organizations: boolean };
}

export const adminApi = {
  organizations: () => api.get<AdminOrganizationList>("/admin/organizations"),
  setVerification: (id: string, action: "verify" | "revoke") =>
    api.post<AdminOrganization>(`/admin/organizations/${id}/verification`, { action }),
};

function message(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "invalid_transition") return `${error.message} The list was refreshed.`;
    return error.message;
  }
  return "Something went wrong. Try again later.";
}

type Pending = { org: AdminOrganization; action: "verify" | "revoke" } | null;

export function OrganizationVerification() {
  const [rows, setRows] = useState<AdminOrganization[] | null>(null);
  const [canVerify, setCanVerify] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; text: string } | null>(
    null,
  );
  const [pending, setPending] = useState<Pending>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(() => {
    adminApi.organizations().then(
      (body) => {
        setRows(body.organizations);
        setCanVerify(body.permissions.verify_organizations);
        setLoadError(null);
      },
      (error: unknown) => {
        setLoadError(message(error));
      },
    );
  }, []);
  useEffect(load, [load]);

  const apply = (org: AdminOrganization, action: "verify" | "revoke") => {
    setBusy(org.id);
    setFeedback(null);
    adminApi.setVerification(org.id, action).then(
      (updated) => {
        setBusy(null);
        setRows((current) => current?.map((r) => (r.id === updated.id ? updated : r)) ?? null);
        setFeedback({
          tone: "success",
          text:
            action === "verify"
              ? `${updated.name} is verified and can publish jobs.`
              : `Verification revoked for ${updated.name}. Its jobs are no longer visible and its applicant review is paused.`,
        });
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
                  <VerificationBadge status={org.verification_status} />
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
        tone={pending?.action === "revoke" ? "destructive" : "default"}
        title={
          pending?.action === "revoke"
            ? `Revoke verification for ${pending.org.name}?`
            : `Verify ${pending?.org.name ?? ""}?`
        }
        description={
          pending?.action === "revoke"
            ? "Its published jobs stop being visible immediately and its owners and admins can no longer review applicants until it is verified again. Drafts and applications are kept."
            : "Confirm that you have checked this organization manually. Its owners and admins will be able to publish jobs. Your name and the time are recorded."
        }
        confirmLabel={pending?.action === "revoke" ? "Revoke verification" : "Verify organization"}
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
