"use client";

import Link from "next/link";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { ApiError, api } from "@/lib/api/client";
import { FormError, SubmitButton, TextField, useFormAction, value } from "./form-kit";

/**
 * Verification needs a click (POST), so a mail scanner that opens the link does not
 * use the single-use token. Without a link, offers to resend one.
 */
export function VerifyEmailForm({ uid, token }: { uid: string | null; token: string | null }) {
  const [result, setResult] = useState<"verified" | "invalid" | "resent" | null>(null);
  const confirm = useFormAction(async () => {
    try {
      await api.post("/auth/verify-email", { uid, token });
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
        Your account is ready.{" "}
        <Link className="underline" href="/sign-in">
          Sign in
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
        <form className="flex flex-col gap-4" onSubmit={confirm.onSubmit}>
          <FormError state={confirm.state} />
          <SubmitButton state={confirm.state}>Confirm my email address</SubmitButton>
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
