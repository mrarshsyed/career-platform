import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getSession } from "@/lib/auth/session";
import { arePublicJobsOpen } from "@/lib/jobs/public-jobs";
import { OpportunityDetail } from "@/modules/candidate/opportunities";
import { OPPORTUNITIES_PATH } from "@/modules/candidate/paths";

// Explicit types: lint runs before `next typegen` generates the PageProps helper in CI.
interface PublicJobPageProps {
  readonly params: Promise<{ jobId: string }>;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const metadata: Metadata = { title: "Job", robots: { index: false, follow: false } };

/**
 * One visible job for a visitor (launch preparation). Applying leads through sign-in
 * or registration back to the candidate job page. A job that is not visible shows the
 * same not-available state as for candidates.
 */
export default async function PublicJobPage({ params }: PublicJobPageProps) {
  const { jobId } = await params;
  if (!UUID.test(jobId)) notFound();
  await connection();
  const session = await getSession();
  if (session.state === "authenticated" && session.me.access.career)
    redirect(`${OPPORTUNITIES_PATH}/${jobId}`);
  if (!(await arePublicJobsOpen())) notFound();
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <OpportunityDetail jobId={jobId} audience="public" />
    </div>
  );
}
