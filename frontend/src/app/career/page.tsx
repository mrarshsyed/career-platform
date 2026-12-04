import type { Metadata } from "next";
import { AreaPlaceholderPage } from "@/components/layout/area-placeholder-page";
import { AccessProblem } from "@/components/states/access-problem";
import { candidateNavigation as navigation, findItem } from "@/config/navigation";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea } from "@/lib/auth/session";

export const metadata: Metadata = { title: findItem(navigation, "")?.label ?? "Candidate" };

export default async function CareerHomePage() {
  // Checked again here: layouts are not re-rendered on client-side navigation.
  const gate = await requireArea("career", AREA_BASE_PATH.career);
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} framed={false} />;
  return <AreaPlaceholderPage navigation={navigation} segment="" />;
}
