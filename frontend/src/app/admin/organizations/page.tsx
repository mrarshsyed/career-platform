import type { Metadata } from "next";
import { AccessProblem } from "@/components/states/access-problem";
import { PageHeader } from "@/components/ui/page-header";
import { adminNavigation as navigation, findItem } from "@/config/navigation";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea } from "@/lib/auth/session";
import { OrganizationVerification } from "@/modules/admin/organizations";

const item = findItem(navigation, "organizations");

export const metadata: Metadata = { title: item?.label ?? "Organizations" };

/** Organizations and manual employer verification (Package 5A). */
export default async function AdminOrganizationsPage() {
  const gate = await requireArea("admin", `${AREA_BASE_PATH.admin}/organizations`);
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} framed={false} />;
  return (
    <>
      <PageHeader
        icon="building"
        title={item?.label ?? "Organizations"}
        description={item?.summary}
      />
      <OrganizationVerification />
    </>
  );
}
