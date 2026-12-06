"use client";

import Link from "next/link";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { ApiError, api } from "@/lib/api/client";
import { safeNextPath } from "@/lib/auth/access";
import { FieldErrors, FormError, SubmitButton, TextField, useFormAction, value } from "./form-kit";

/**
 * Completing verification sets the account's first password, so only the mailbox
 * owner can activate it. Verification needs a submission (POST), so a mail scanner
 * that opens the link does not use the single-use token. Without a link, offers to
 * resend one.
 */
export function VerifyEmailForm({
  uid,
  token,
  next = null,
}: {
  uid: string | null;
  token: string | null;
  /** Where to continue after signing in (the job a visitor was viewing). */
  next?: string | null;
}) {
  const safeNext = safeNextPath(next);
  const signInHref = safeNext ? `/sign-in?next=${encodeURIComponent(safeNext)}` : "/sign-in";
  const [result, setResult] = useState<"verified" | "invalid" | "resent" | null>(null);
  const confirm = useFormAction(async (data) => {
    const password = value(data, "password");
    if (password !== value(data, "confirm_password")) {
      throw new FieldErrors({ confirm_password: ["The passwords do not match."] });
    }
    try {
      await api.post("/auth/verify-email", { uid, token, password });
      setResult("verified");
    } catch (error) {
      if (error instanceof ApiError && error.code === "invalid_token") {
        setResult("invalid");
        return;
      }
      throw error;
    }
  });
  const resend = useFormAction(async (data) => {
    await api.post("/auth/verify-email/resend", { email: value(data, "email") });
    setResult("resent");
  });

  if (result === "verified") {
    return (
      <Alert tone="success" live="status" title="Email verified">
        Your password is set and your account is ready.{" "}
        <Link className="underline" href={signInHref}>
          {safeNext ? "Sign in and continue to the job" : "Sign in"}
        </Link>
        .
      </Alert>
    );
  }
  if (result === "resent") {
    return (
      <Alert tone="success" live="status" title="Check your email">
        If an unverified account uses that address, a new link is on its way.
      </Alert>
    );
  }
  return (
    <div className="flex flex-col gap-6">
      {uid && token && result !== "invalid" && (
        <form className="flex flex-col gap-4" onSubmit={confirm.onSubmit} noValidate>
          <FormError state={confirm.state} />
          <TextField
            id="verify-password"
            field="password"
            label="Choose a password"
            type="password"
            autoComplete="new-password"
            description="At least 12 characters. Avoid common passwords."
            minLength={12}
            required
            state={confirm.state}
          />
          <TextField
            id="verify-confirm-password"
            field="confirm_password"
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            required
            state={confirm.state}
          />
          <SubmitButton state={confirm.state}>Verify email and set password</SubmitButton>
        </form>
      )}
      {result === "invalid" && (
        <Alert tone="error" live="alert">
          This link is invalid, has expired or was already used. Request a new one below.
        </Alert>
      )}
      <form className="flex flex-col gap-4" onSubmit={resend.onSubmit} noValidate>
        <FormError state={resend.state} />
        <TextField
          id="resend-email"
          field="email"
          label="Email"
          type="email"
          autoComplete="email"
          description="Send a new verification link"
          required
          state={resend.state}
        />
        <SubmitButton state={resend.state}>Send a new link</SubmitButton>
      </form>
    </div>
  );
}
