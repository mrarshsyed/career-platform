import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccessProblem } from "@/components/states/access-problem";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea } from "@/lib/auth/session";
import { OpportunityDetail } from "@/modules/candidate/opportunities";

// Explicit types: lint runs before `next typegen` generates the PageProps helper in CI.
interface OpportunityPageProps {
  readonly params: Promise<{ jobId: string }>;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const metadata: Metadata = { title: "Job" };

/** One visible job (Package 5A); a job that is no longer visible shows a not-available state. */
export default async function OpportunityPage({ params }: OpportunityPageProps) {
  const { jobId } = await params;
  const gate = await requireArea("career", `${AREA_BASE_PATH.career}/opportunities/${jobId}`);
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} framed={false} />;
  if (!UUID.test(jobId)) notFound();
  return <OpportunityDetail jobId={jobId} />;
}
