import type { Metadata } from "next";
import { AuthCard } from "@/modules/identity/auth-card";
import { param } from "@/modules/identity/search-params";
import { VerifyEmailForm } from "@/modules/identity/verify-email-form";

export const metadata: Metadata = {
  title: "Verify your email",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  const params = await searchParams;
  return (
    <AuthCard title="Verify your email">
      <VerifyEmailForm uid={param(params, "uid")} token={param(params, "token")} />
    </AuthCard>
  );
}
