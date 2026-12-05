import type { Metadata } from "next";
import { AccessProblem } from "@/components/states/access-problem";
import { PageHeader } from "@/components/ui/page-header";
import { candidateNavigation as navigation, findItem } from "@/config/navigation";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea } from "@/lib/auth/session";
import { CareerPaths } from "@/modules/candidate/career-paths";

const item = findItem(navigation, "grow");

export const metadata: Metadata = { title: item?.label ?? "Grow" };

/** Grow (Package 4): career paths, requirement statuses and the action plan. */
export default async function GrowPage() {
  // Checked again here: layouts are not re-rendered on client-side navigation.
  const gate = await requireArea("career", `${AREA_BASE_PATH.career}/grow`);
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} framed={false} />;
  return (
    <>
      <PageHeader title={item?.label ?? "Grow"} description={item?.summary} />
      <CareerPaths />
    </>
  );
}
