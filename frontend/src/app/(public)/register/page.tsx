import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { isRegistrationOpen } from "@/lib/auth/registration";
import { AuthCard } from "@/modules/identity/auth-card";
import { RegisterForm } from "@/modules/identity/register-form";
import { param } from "@/modules/identity/search-params";

// Explicit types: lint runs before `next typegen` generates the PageProps helper in CI.
interface SearchParamsPageProps {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const metadata: Metadata = {
  title: "Create a candidate account",
  robots: { index: false, follow: false },
};

/**
 * Candidate registration. Gated server-side by the backend's registration switch,
 * which is closed by default in staging and production (owner decision): a closed
 * or unreachable backend gives a 404, the same as any route that does not exist.
 * Employers register separately (/employer/register, LP-6, when its switch is open);
 * administrator accounts are provisioned, never registered.
 */
export default async function RegisterPage({ searchParams }: SearchParamsPageProps) {
  // Evaluated on every request, never prerendered: the switch is read at runtime.
  await connection();
  if (!(await isRegistrationOpen())) notFound();
  // The job a visitor was viewing (launch preparation). Only a UUID is passed on; the
  // backend keeps it only if the job is visible and builds the return link itself.
  const raw = param(await searchParams, "job");
  const job = raw && UUID.test(raw) ? raw : null;
  return (
    <AuthCard
      title="Create a candidate account"
      description="This creates a candidate account. Employer and administrator accounts are set up separately."
      footer={
        <>
          Already have an account?{" "}
          <Link
            className="text-primary underline"
            href={
              job
                ? `/sign-in?next=${encodeURIComponent(`/career/opportunities/${job}`)}`
                : "/sign-in"
            }
          >
            Sign in
          </Link>
        </>
      }
    >
      <RegisterForm job={job} />
    </AuthCard>
  );
}
