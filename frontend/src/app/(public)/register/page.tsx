import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { isRegistrationOpen } from "@/lib/auth/registration";
import { AuthCard } from "@/modules/identity/auth-card";
import { RegisterForm } from "@/modules/identity/register-form";

export const metadata: Metadata = {
  title: "Create a candidate account",
  robots: { index: false, follow: false },
};

/**
 * Candidate registration. Gated server-side by the backend's registration switch,
 * which is closed by default in staging and production (owner decision): a closed
 * or unreachable backend gives a 404, the same as any route that does not exist.
 * Employer and administrator accounts are provisioned, never registered.
 */
export default async function RegisterPage() {
  // Evaluated on every request, never prerendered: the switch is read at runtime.
  await connection();
  if (!(await isRegistrationOpen())) notFound();
  return (
    <AuthCard
      title="Create a candidate account"
      description="Employer and administrator accounts are set up by invitation."
      footer={
        <>
          Already have an account?{" "}
          <Link className="text-primary underline" href="/sign-in">
            Sign in
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthCard>
  );
}
