import type { Metadata } from "next";
import { AccessProblem } from "@/components/states/access-problem";
import { PageHeader } from "@/components/ui/page-header";
import { candidateNavigation as navigation, findItem } from "@/config/navigation";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea } from "@/lib/auth/session";
import { CareerAgent } from "@/modules/candidate/career-agent";

const item = findItem(navigation, "agent");

export const metadata: Metadata = { title: item?.label ?? "Career Agent" };

/** The read-only Career Agent (Package 4). */
export default async function CareerAgentPage() {
  // Checked again here: layouts are not re-rendered on client-side navigation.
  const gate = await requireArea("career", `${AREA_BASE_PATH.career}/agent`);
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} framed={false} />;
  return (
    <>
      <PageHeader title={item?.label ?? "Career Agent"} description={item?.summary} />
      <CareerAgent />
    </>
  );
}
