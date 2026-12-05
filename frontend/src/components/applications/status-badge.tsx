import { Badge, type BadgeTone } from "@/components/ui/badge";
import { APPLICATION_STATUS_LABEL, APPLICATION_STATUS_TONE } from "@/lib/applications/labels";
import type { ApplicationStatus } from "@/lib/applications/types";

/**
 * The single application status label, used wherever a status is shown (job lists,
 * job detail, My Applications, employer applicants). Unknown values fall back to a
 * neutral "Status unavailable" instead of a raw code.
 */
export function ApplicationStatusBadge({
  status,
  className,
}: {
  readonly status: ApplicationStatus;
  readonly className?: string;
}) {
  const label = APPLICATION_STATUS_LABEL[status] as string | undefined;
  const tone = APPLICATION_STATUS_TONE[status] as BadgeTone | undefined;
  return (
    <Badge tone={tone ?? "neutral"} className={className}>
      {label ?? "Status unavailable"}
    </Badge>
  );
}
