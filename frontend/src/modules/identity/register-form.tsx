"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { api } from "@/lib/api/client";
import { FormError, SubmitButton, TextField, useFormAction, value } from "./form-kit";

export function RegisterForm() {
  const [sent, setSent] = useState(false);
  const { state, onSubmit } = useFormAction(async (data) => {
    await api.post("/auth/register", {
      full_name: value(data, "full_name"),
      email: value(data, "email"),
      password: value(data, "password"),
    });
    setSent(true);
  });
  if (sent) {
    return (
      <Alert tone="success" live="status" title="Check your email">
        If the address can be used, we have sent a link to verify it. The link expires in 24 hours.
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
      <TextField
        id="register-password"
        field="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        description="At least 12 characters. Avoid common passwords."
        minLength={12}
        required
        state={state}
      />
      <SubmitButton state={state}>Create account</SubmitButton>
    </form>
  );
}
