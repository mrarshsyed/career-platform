import type { Metadata } from "next";
import { AccessProblem } from "@/components/states/access-problem";
import { UnavailableState } from "@/components/states/status-state";
import { PageHeader } from "@/components/ui/page-header";
import { candidateNavigation as navigation, findItem } from "@/config/navigation";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea } from "@/lib/auth/session";
import { GettingStartedPanel } from "@/modules/candidate/getting-started-panel";

const home = findItem(navigation, "");

export const metadata: Metadata = { title: home?.label ?? "Candidate" };

/**
 * Career Home. Package 3 adds the getting-started panel (D-028), shown in every
 * onboarding state; the dashboard itself remains a Package 4 placeholder.
 */
export default async function CareerHomePage() {
  // Checked again here: layouts are not re-rendered on client-side navigation.
  const gate = await requireArea("career", AREA_BASE_PATH.career);
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} framed={false} />;
  return (
    <>
      <PageHeader title={home?.label ?? "Career Home"} description={home?.summary} />
      <GettingStartedPanel />
      <UnavailableState
        feature="Your career dashboard"
        plannedPackage={home?.plannedPackage ?? 4}
      />
    </>
  );
}
