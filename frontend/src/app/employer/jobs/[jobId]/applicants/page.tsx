import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccessProblem } from "@/components/states/access-problem";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea } from "@/lib/auth/session";
import { ApplicantList } from "@/modules/employer/applicants";

// Explicit types: lint runs before `next typegen` generates the PageProps helper in CI.
interface ApplicantsPageProps {
  readonly params: Promise<{ jobId: string }>;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const metadata: Metadata = { title: "Applicants" };

/** A job's applicants (Package 5C). */
export default async function ApplicantsPage({ params }: ApplicantsPageProps) {
  const { jobId } = await params;
  const gate = await requireArea("employer", `${AREA_BASE_PATH.employer}/jobs/${jobId}/applicants`);
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} framed={false} />;
  if (!UUID.test(jobId)) notFound();
  return <ApplicantList jobId={jobId} />;
}
