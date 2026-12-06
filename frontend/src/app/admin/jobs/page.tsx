import type { Metadata } from "next";
import { AccessProblem } from "@/components/states/access-problem";
import { PageHeader } from "@/components/ui/page-header";
import { adminNavigation as navigation, findItem } from "@/config/navigation";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea } from "@/lib/auth/session";
import { JobModeration } from "@/modules/admin/job-moderation";

const item = findItem(navigation, "jobs");

export const metadata: Metadata = { title: item?.label ?? "Jobs" };

/** Job moderation holds (Package 6D). */
export default async function AdminJobsPage() {
  const gate = await requireArea("admin", `${AREA_BASE_PATH.admin}/jobs`);
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} framed={false} />;
  return (
    <>
      <PageHeader icon="shield" title={item?.label ?? "Jobs"} description={item?.summary} />
      <JobModeration />
    </>
  );
}
