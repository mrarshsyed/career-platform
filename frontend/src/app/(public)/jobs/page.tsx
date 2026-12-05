import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { PageHeader } from "@/components/ui/page-header";
import { getSession } from "@/lib/auth/session";
import { arePublicJobsOpen } from "@/lib/jobs/public-jobs";
import { OpportunityList } from "@/modules/candidate/opportunities";
import { OPPORTUNITIES_PATH } from "@/modules/candidate/paths";

// Not indexed until public launch and SEO are approved (docs/launch/PUBLIC_JOURNEYS.md).
export const metadata: Metadata = { title: "Jobs", robots: { index: false, follow: false } };

/**
 * Public job list (launch preparation): the same visible jobs candidates see, without
 * the comparison. Gated by the backend's PUBLIC_JOBS_ENABLED switch (off by default
 * when deployed): closed or unreachable gives a 404. A signed-in candidate goes to
 * Opportunities, where each job is compared with their profile.
 */
export default async function PublicJobsPage() {
  await connection();
  const session = await getSession();
  if (session.state === "authenticated" && session.me.access.career) redirect(OPPORTUNITIES_PATH);
  if (!(await arePublicJobsOpen())) notFound();
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6">
      <PageHeader title="Jobs" description="Open jobs from verified employers." />
      <OpportunityList audience="public" />
    </div>
  );
}
