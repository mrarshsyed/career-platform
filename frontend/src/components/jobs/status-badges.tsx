import { Badge, type BadgeTone } from "@/components/ui/badge";

/**
 * Shared status labels for jobs and employer organizations (employer job list and
 * editor, Super Admin verification and moderation). One wording and one tone per
 * state; the text always carries the meaning, the dot and colour only repeat it.
 * Unknown values fall back to a neutral "Status unavailable".
 */
export type JobEffectiveStatus = "draft" | "published" | "expired" | "closed";

export const JOB_STATUS_LABEL: Record<JobEffectiveStatus, string> = {
  draft: "Draft",
  published: "Published",
  expired: "Expired",
  closed: "Closed",
};

const JOB_STATUS_TONE: Record<JobEffectiveStatus, BadgeTone> = {
  draft: "neutral",
  published: "success",
  expired: "warning",
  closed: "outline",
};

function Labelled({
  label,
  tone,
  className,
}: {
  readonly label: string | undefined;
  readonly tone: BadgeTone | undefined;
  readonly className?: string;
}) {
  return (
    <Badge tone={tone ?? "neutral"} dot className={className}>
      {label ?? "Status unavailable"}
    </Badge>
  );
}

export function JobStatusBadge({
  status,
  className,
}: {
  readonly status: JobEffectiveStatus;
  readonly className?: string;
}) {
  return (
    <Labelled
      // Indexed by a runtime value from the API: an unknown status gives undefined.
      label={(JOB_STATUS_LABEL as Partial<Record<string, string>>)[status]}
      tone={(JOB_STATUS_TONE as Partial<Record<string, BadgeTone>>)[status]}
      className={className}
    />
  );
}

/** Whether candidates can see a job now. A moderation hold is named as such. */
export function CandidateVisibilityBadge({
  visible,
  held,
  className,
}: {
  readonly visible: boolean;
  readonly held: boolean;
  readonly className?: string;
}) {
  if (held) return <Labelled label="On hold by moderation" tone="warning" className={className} />;
  return visible ? (
    <Labelled label="Visible to candidates" tone="success" className={className} />
  ) : (
    <Labelled label="Not visible" tone="neutral" className={className} />
  );
}

export type VerificationStatus = "verified" | "unverified";

export function VerificationBadge({
  status,
  className,
}: {
  readonly status: string;
  readonly className?: string;
}) {
  if (status === "verified")
    return <Labelled label="Verified" tone="success" className={className} />;
  if (status === "unverified")
    return <Labelled label="Not verified" tone="warning" className={className} />;
  return <Labelled label={undefined} tone={undefined} className={className} />;
}

export function AccountStatusBadge({
  status,
  className,
}: {
  readonly status: string;
  readonly className?: string;
}) {
  if (status === "active") return <Labelled label="Active" tone="neutral" className={className} />;
  if (status === "suspended")
    return <Labelled label="Suspended" tone="warning" className={className} />;
  return <Labelled label={undefined} tone={undefined} className={className} />;
}
