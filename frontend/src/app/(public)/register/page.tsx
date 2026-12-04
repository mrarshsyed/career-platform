import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/modules/identity/auth-card";
import { RegisterForm } from "@/modules/identity/register-form";

export const metadata: Metadata = {
  title: "Create a candidate account",
  robots: { index: false, follow: false },
};

/**
 * Candidate registration. Not linked from the public site until the owner opens
 * registration (DEC-2A-1); employer and administrator accounts are provisioned.
 */
export default function RegisterPage() {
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
