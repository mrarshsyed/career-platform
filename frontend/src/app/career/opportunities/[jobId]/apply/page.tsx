import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccessProblem } from "@/components/states/access-problem";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea } from "@/lib/auth/session";
import { ApplyReview } from "@/modules/candidate/apply";

// Explicit types: lint runs before `next typegen` generates the PageProps helper in CI.
interface ApplyPageProps {
  readonly params: Promise<{ jobId: string }>;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const metadata: Metadata = { title: "Apply" };

/** Review what will be shared and apply (Package 5B). */
export default async function ApplyPage({ params }: ApplyPageProps) {
  const { jobId } = await params;
  const gate = await requireArea("career", `${AREA_BASE_PATH.career}/opportunities/${jobId}/apply`);
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} framed={false} />;
  if (!UUID.test(jobId)) notFound();
  return <ApplyReview jobId={jobId} />;
}
