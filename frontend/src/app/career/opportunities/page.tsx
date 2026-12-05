import type { Metadata } from "next";
import { AccessProblem } from "@/components/states/access-problem";
import { PageHeader } from "@/components/ui/page-header";
import { candidateNavigation as navigation, findItem } from "@/config/navigation";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea } from "@/lib/auth/session";
import { OpportunityList } from "@/modules/candidate/opportunities";

const item = findItem(navigation, "opportunities");

export const metadata: Metadata = { title: item?.label ?? "Opportunities" };

/** Opportunities (Package 5A): visible published jobs, no matching yet. */
export default async function OpportunitiesPage() {
  const gate = await requireArea("career", `${AREA_BASE_PATH.career}/opportunities`);
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} framed={false} />;
  return (
    <>
      <PageHeader title={item?.label ?? "Opportunities"} description={item?.summary} />
      <OpportunityList />
    </>
  );
}
