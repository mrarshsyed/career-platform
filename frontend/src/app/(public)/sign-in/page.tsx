import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/modules/identity/auth-card";
import { param } from "@/modules/identity/search-params";
import { SignInForm } from "@/modules/identity/sign-in-form";

// Explicit types: lint runs before `next typegen` generates the PageProps helper in CI.
interface SearchParamsPageProps {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default async function SignInPage({ searchParams }: SearchParamsPageProps) {
  const next = param(await searchParams, "next");
  return (
    <AuthCard
      title="Sign in"
      footer={
        <>
          New candidate?{" "}
          <Link className="text-primary underline" href="/register">
            Create an account
          </Link>
        </>
      }
    >
      <SignInForm next={next} />
    </AuthCard>
  );
}
