import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccessProblem } from "@/components/states/access-problem";
import { AREA_BASE_PATH } from "@/lib/auth/access";
import { requireArea } from "@/lib/auth/session";
import { ApplicationDetail } from "@/modules/candidate/applications";

// Explicit types: lint runs before `next typegen` generates the PageProps helper in CI.
interface ApplicationPageProps {
  readonly params: Promise<{ applicationId: string }>;
  readonly searchParams: Promise<{ submitted?: string | string[] }>;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const metadata: Metadata = { title: "Application" };

/** One of the candidate's own applications (Package 5B). */
export default async function ApplicationPage({ params, searchParams }: ApplicationPageProps) {
  const { applicationId } = await params;
  const gate = await requireArea(
    "career",
    `${AREA_BASE_PATH.career}/applications/${applicationId}`,
  );
  if (gate.kind !== "allow") return <AccessProblem kind={gate.kind} framed={false} />;
  if (!UUID.test(applicationId)) notFound();
  const { submitted } = await searchParams;
  return <ApplicationDetail applicationId={applicationId} justSubmitted={submitted === "1"} />;
}
