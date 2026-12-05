import type { Metadata } from "next";
import { AccessProblem } from "@/components/states/access-problem";
import { PageHeader } from "@/components/ui/page-header";
import { candidateNavigation as navigation, findItem } from "@/config/navigation";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea } from "@/lib/auth/session";
import { ApplicationList } from "@/modules/candidate/applications";

const item = findItem(navigation, "applications");

export const metadata: Metadata = { title: item?.label ?? "Applications" };

/** The candidate's own applications (Package 5B). */
export default async function ApplicationsPage() {
  const gate = await requireArea("career", `${AREA_BASE_PATH.career}/applications`);
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} framed={false} />;
  return (
    <>
      <PageHeader title={item?.label ?? "Applications"} description={item?.summary} />
      <ApplicationList />
    </>
  );
}
