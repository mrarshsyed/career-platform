import type { Metadata } from "next";
import { AccessProblem } from "@/components/states/access-problem";
import { PageHeader } from "@/components/ui/page-header";
import { candidateNavigation as navigation, findItem } from "@/config/navigation";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea } from "@/lib/auth/session";
import { CareerOverview } from "@/modules/candidate/career-overview";
import { GettingStartedPanel } from "@/modules/candidate/getting-started-panel";

const home = findItem(navigation, "");

export const metadata: Metadata = { title: home?.label ?? "Candidate" };

/**
 * Career Home. Package 3: the getting-started panel and Profile Strength (D-028),
 * shown in every onboarding state. Package 4: the evidence-based career overview.
 */
export default async function CareerHomePage() {
  // Checked again here: layouts are not re-rendered on client-side navigation.
  const gate = await requireArea("career", AREA_BASE_PATH.career);
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} framed={false} />;
  return (
    <>
      <PageHeader title={home?.label ?? "Career Home"} description={home?.summary} />
      <GettingStartedPanel name={gate.me.full_name} />
      <CareerOverview />
    </>
  );
}
