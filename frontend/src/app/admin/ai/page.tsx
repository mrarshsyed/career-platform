import type { Metadata } from "next";
import { AccessProblem } from "@/components/states/access-problem";
import { PageHeader } from "@/components/ui/page-header";
import { adminNavigation as navigation, findItem } from "@/config/navigation";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea } from "@/lib/auth/session";
import { AiControls } from "@/modules/admin/ai-controls";

const item = findItem(navigation, "ai");

export const metadata: Metadata = { title: item?.label ?? "AI management" };

/** AI gateway controls and usage (Package 6C). */
export default async function AdminAiPage() {
  const gate = await requireArea("admin", `${AREA_BASE_PATH.admin}/ai`);
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} framed={false} />;
  return (
    <>
      <PageHeader title={item?.label ?? "AI management"} description={item?.summary} />
      <AiControls />
    </>
  );
}
