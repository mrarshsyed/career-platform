import type { Metadata } from "next";
import { AuthCard } from "@/modules/identity/auth-card";
import { param } from "@/modules/identity/search-params";
import { VerifyEmailForm } from "@/modules/identity/verify-email-form";

// Explicit types: lint runs before `next typegen` generates the PageProps helper in CI.
interface SearchParamsPageProps {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = {
  title: "Verify your email",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function VerifyEmailPage({ searchParams }: SearchParamsPageProps) {
  const params = await searchParams;
  return (
    <AuthCard title="Verify your email">
      <VerifyEmailForm
        uid={param(params, "uid")}
        token={param(params, "token")}
        next={param(params, "next")}
      />
    </AuthCard>
  );
}
