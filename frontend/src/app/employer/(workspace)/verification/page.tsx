import type { Metadata } from "next";
import { AccessProblem } from "@/components/states/access-problem";
import { PageHeader } from "@/components/ui/page-header";
import { employerNavigation as navigation, findItem } from "@/config/navigation";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea } from "@/lib/auth/session";
import { OrganizationVerificationRequest } from "@/modules/employer/verification";

const item = findItem(navigation, "verification");

export const metadata: Metadata = { title: item?.label ?? "Verification" };

/** Organization verification request (LP-6). */
export default async function EmployerVerificationPage() {
  // Checked again here: layouts are not re-rendered on client-side navigation.
  const gate = await requireArea("employer", `${AREA_BASE_PATH.employer}/verification`);
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} framed={false} />;
  return (
    <>
      <PageHeader icon="shield" title={item?.label ?? "Verification"} description={item?.summary} />
      <OrganizationVerificationRequest />
    </>
  );
}
