import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { isEmployerRegistrationOpen } from "@/lib/auth/employer-registration";
import { AuthCard } from "@/modules/identity/auth-card";
import { EmployerRegisterForm } from "@/modules/identity/employer-register-form";

export const metadata: Metadata = {
  title: "Register your organization",
  robots: { index: false, follow: false },
};

/**
 * Employer self-signup (LP-6). Gated server-side by the backend's
 * PUBLIC_EMPLOYER_REGISTRATION_ENABLED switch, off by default in staging and
 * production: a closed or unreachable backend gives a 404.
 */
export default async function EmployerRegisterPage() {
  // Evaluated on every request, never prerendered: the switch is read at runtime.
  await connection();
  if (!(await isEmployerRegistrationOpen())) notFound();
  return (
    <AuthCard
      title="Register your organization"
      description="Create an employer account. You can draft jobs straight away; publishing opens once our team has verified your organization."
      footer={
        <>
          Already have an employer account?{" "}
          <Link className="text-primary underline" href="/sign-in">
            Sign in
          </Link>
        </>
      }
    >
      <EmployerRegisterForm />
    </AuthCard>
  );
}
