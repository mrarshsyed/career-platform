import type { Metadata } from "next";
import { AuthCard } from "@/modules/identity/auth-card";
import { MfaFlow } from "@/modules/identity/mfa-flow";
import { param } from "@/modules/identity/search-params";

export const metadata: Metadata = {
  title: "Two-factor authentication",
  robots: { index: false, follow: false },
};

export default async function MfaPage({ searchParams }: PageProps<"/mfa">) {
  return (
    <AuthCard title="Two-factor authentication">
      <MfaFlow next={param(await searchParams, "next")} />
    </AuthCard>
  );
}
