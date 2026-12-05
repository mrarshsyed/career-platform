import type { Metadata } from "next";
import { AccessProblem } from "@/components/states/access-problem";
import { PageHeader } from "@/components/ui/page-header";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea } from "@/lib/auth/session";
import { CareerProfile } from "@/modules/candidate/career-profile";

export const metadata: Metadata = { title: "Career Profile" };

export default async function CareerProfilePage() {
  const gate = await requireArea("career", `${AREA_BASE_PATH.career}/profile`);
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} framed={false} />;
  return (
    <>
      <PageHeader
        title="Career Profile"
        description="Your Digital Twin: the details you confirmed. It is private to you."
        breadcrumbs={[
          { label: "Candidate", href: AREA_BASE_PATH.career },
          { label: "Career Profile" },
        ]}
      />
      <CareerProfile />
    </>
  );
}
