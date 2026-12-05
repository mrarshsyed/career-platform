"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { api } from "@/lib/api/client";
import { FormError, SubmitButton, TextField, useFormAction, value } from "./form-kit";

/** `job`: the job a visitor was viewing; the verification link returns to it. */
export function RegisterForm({ job = null }: { readonly job?: string | null } = {}) {
  const [sent, setSent] = useState(false);
  const { state, onSubmit } = useFormAction(async (data) => {
    await api.post("/auth/register", {
      full_name: value(data, "full_name"),
      email: value(data, "email"),
      ...(job ? { job } : {}),
    });
    setSent(true);
  });
  if (sent) {
    return (
      <Alert tone="success" live="status" title="Check your email">
        If the address can be used, we have sent a link to verify it and choose your password. The
        link expires in 24 hours.
        {job && " After you verify and sign in, you return to the job you were viewing."}
      </Alert>
    );
  }
  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      <FormError state={state} />
      <TextField
        id="register-name"
        field="full_name"
        label="Full name"
        autoComplete="name"
        maxLength={150}
        required
        state={state}
      />
      <TextField
        id="register-email"
        field="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        state={state}
      />
      <p className="text-body-sm text-muted-foreground">
        You will choose your password from the link we email you, so only the owner of the address
        can activate the account.
      </p>
      <SubmitButton state={state}>Create account</SubmitButton>
    </form>
  );
}
