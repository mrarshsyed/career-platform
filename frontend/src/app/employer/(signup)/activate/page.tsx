import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { isEmployerRegistrationOpen } from "@/lib/auth/employer-registration";
import { AuthCard } from "@/modules/identity/auth-card";
import { EmployerActivateForm } from "@/modules/identity/employer-activate-form";
import { param } from "@/modules/identity/search-params";

// Explicit types: lint runs before `next typegen` generates the PageProps helper in CI.
interface SearchParamsPageProps {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = {
  title: "Activate your employer account",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** The emailed activation link (LP-6). Gated by the same switch as registration. */
export default async function EmployerActivatePage({ searchParams }: SearchParamsPageProps) {
  await connection();
  if (!(await isEmployerRegistrationOpen())) notFound();
  const params = await searchParams;
  return (
    <AuthCard title="Activate your employer account">
      <EmployerActivateForm
        uid={param(params, "uid")}
        token={param(params, "token")}
        signup={param(params, "signup")}
      />
    </AuthCard>
  );
}
