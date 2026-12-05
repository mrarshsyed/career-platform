import type { Metadata } from "next";
import { Suspense } from "react";
import { AccessProblem } from "@/components/states/access-problem";
import { LoadingState } from "@/components/ui/loading";
import { PageHeader } from "@/components/ui/page-header";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea } from "@/lib/auth/session";
import { OnboardingWizard } from "@/modules/candidate/onboarding-wizard";

export const metadata: Metadata = { title: "Set up your profile" };

export default async function OnboardingPage() {
  const gate = await requireArea("career", `${AREA_BASE_PATH.career}/onboarding`);
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} framed={false} />;
  return (
    <>
      <PageHeader
        title="Set up your profile"
        description="Your profile is private. Employers cannot see it."
        breadcrumbs={[
          { label: "Candidate", href: AREA_BASE_PATH.career },
          { label: "Set up your profile" },
        ]}
      />
      <Suspense fallback={<LoadingState label="Loading your progress" rows={2} />}>
        <OnboardingWizard />
      </Suspense>
    </>
  );
}
