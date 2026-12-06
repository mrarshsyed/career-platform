import type { Metadata } from "next";
import { AreaPlaceholderPage } from "@/components/layout/area-placeholder-page";
import { AccessProblem } from "@/components/states/access-problem";
import { employerNavigation as navigation, findItem } from "@/config/navigation";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea } from "@/lib/auth/session";

export const metadata: Metadata = { title: findItem(navigation, "")?.label ?? "Employer" };

export default async function EmployerHomePage() {
  // Checked again here: layouts are not re-rendered on client-side navigation.
  const gate = await requireArea("employer", AREA_BASE_PATH.employer);
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} framed={false} />;
  return <AreaPlaceholderPage navigation={navigation} segment="" />;
}
