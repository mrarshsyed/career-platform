import type { Metadata } from "next";
import { AccessProblem } from "@/components/states/access-problem";
import { PageHeader } from "@/components/ui/page-header";
import { adminNavigation as navigation, findItem } from "@/config/navigation";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea } from "@/lib/auth/session";
import { MasterData } from "@/modules/admin/catalogue";

const item = findItem(navigation, "master-data");

export const metadata: Metadata = { title: item?.label ?? "Master data" };

/** Occupation and skill master data (Package 6B). */
export default async function AdminMasterDataPage() {
  const gate = await requireArea("admin", `${AREA_BASE_PATH.admin}/master-data`);
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} framed={false} />;
  return (
    <>
      <PageHeader title={item?.label ?? "Master data"} description={item?.summary} />
      <MasterData />
    </>
  );
}
