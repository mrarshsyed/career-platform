import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccessProblem } from "@/components/states/access-problem";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea } from "@/lib/auth/session";
import { ApplicantDetail } from "@/modules/employer/applicants";

// Explicit types: lint runs before `next typegen` generates the PageProps helper in CI.
interface ApplicantPageProps {
  readonly params: Promise<{ jobId: string; applicationId: string }>;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const metadata: Metadata = { title: "Applicant" };

/** One application to a job (Package 5C): snapshot, status and internal notes. */
export default async function ApplicantPage({ params }: ApplicantPageProps) {
  const { jobId, applicationId } = await params;
  const gate = await requireArea(
    "employer",
    `${AREA_BASE_PATH.employer}/jobs/${jobId}/applicants/${applicationId}`,
  );
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} framed={false} />;
  if (!UUID.test(jobId) || !UUID.test(applicationId)) notFound();
  return <ApplicantDetail jobId={jobId} applicationId={applicationId} />;
}
