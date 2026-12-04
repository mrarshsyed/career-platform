import type { Metadata } from "next";
import { AuthCard } from "@/modules/identity/auth-card";
import { PasswordResetConfirmForm } from "@/modules/identity/password-reset-forms";
import { param } from "@/modules/identity/search-params";

// Explicit types: lint runs before `next typegen` generates the PageProps helper in CI.
interface SearchParamsPageProps {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** Also used by invitation links for provisioned employer and administrator accounts. */
export default async function PasswordResetConfirmPage({ searchParams }: SearchParamsPageProps) {
  const params = await searchParams;
  return (
    <AuthCard title="Choose a new password">
      <PasswordResetConfirmForm uid={param(params, "uid")} token={param(params, "token")} />
    </AuthCard>
  );
}
