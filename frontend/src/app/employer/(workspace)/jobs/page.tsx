import type { Metadata } from "next";
import { AccessProblem } from "@/components/states/access-problem";
import { PageHeader } from "@/components/ui/page-header";
import { employerNavigation as navigation, findItem } from "@/config/navigation";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea } from "@/lib/auth/session";
import { JobList } from "@/modules/employer/job-list";

const item = findItem(navigation, "jobs");

export const metadata: Metadata = { title: item?.label ?? "Jobs" };

/** Employer jobs (Package 5A). */
export default async function EmployerJobsPage() {
  // Checked again here: layouts are not re-rendered on client-side navigation.
  const gate = await requireArea("employer", `${AREA_BASE_PATH.employer}/jobs`);
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} framed={false} />;
  return (
    <>
      <PageHeader icon="briefcase" title={item?.label ?? "Jobs"} description={item?.summary} />
      <JobList />
    </>
  );
}
