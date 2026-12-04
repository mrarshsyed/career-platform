import type { Metadata } from "next";
import { AuthCard } from "@/modules/identity/auth-card";
import { PasswordResetRequestForm } from "@/modules/identity/password-reset-forms";

export const metadata: Metadata = {
  title: "Reset your password",
  robots: { index: false, follow: false },
};

export default function PasswordResetPage() {
  return (
    <AuthCard
      title="Reset your password"
      description="Enter your account email. We will send a link to choose a new password."
    >
      <PasswordResetRequestForm />
    </AuthCard>
  );
}
