import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccessProblem } from "@/components/states/access-problem";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea } from "@/lib/auth/session";
import { JobEditor } from "@/modules/employer/job-editor";

// Explicit types: lint runs before `next typegen` generates the PageProps helper in CI.
interface JobPageProps {
  readonly params: Promise<{ jobId: string }>;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const metadata: Metadata = { title: "Job" };

/** One employer job (Package 5A): edit, publish, close. */
export default async function EmployerJobPage({ params }: JobPageProps) {
  const { jobId } = await params;
  const gate = await requireArea("employer", `${AREA_BASE_PATH.employer}/jobs/${jobId}`);
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} framed={false} />;
  if (!UUID.test(jobId)) notFound();
  return <JobEditor jobId={jobId} />;
}
