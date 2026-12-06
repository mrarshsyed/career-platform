"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { api } from "@/lib/api/client";
import { FormError, SubmitButton, TextField, useFormAction, value } from "./form-kit";

/**
 * Employer self-signup (LP-6). Nothing is created until the mailbox owner completes the
 * emailed link, and the response is the same whether or not the address already has an
 * account, so the form never reveals which addresses are registered.
 */
export function EmployerRegisterForm() {
  const [sent, setSent] = useState(false);
  const { state, onSubmit } = useFormAction(async (data) => {
    await api.post("/auth/employer/register", {
      full_name: value(data, "full_name"),
      email: value(data, "email"),
      organization_name: value(data, "organization_name"),
    });
    setSent(true);
  });
  if (sent) {
    return (
      <Alert tone="success" live="status" title="Check your email">
        If the address can be used, we have sent a link to confirm it and choose your password. The
        link expires in 24 hours. Your organization is created only when you use it.
      </Alert>
    );
  }
  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      <FormError state={state} />
      <TextField
        id="employer-register-name"
        field="full_name"
        label="Your full name"
        autoComplete="name"
        maxLength={150}
        required
        state={state}
      />
      <TextField
        id="employer-register-email"
        field="email"
        label="Work email"
        type="email"
        autoComplete="email"
        required
        state={state}
      />
      <TextField
        id="employer-register-organization"
        field="organization_name"
        label="Organization name"
        autoComplete="organization"
        maxLength={150}
        description="A new organization is created for you. To join an existing one, ask its owner to invite you."
        required
        state={state}
      />
      <p className="text-body-sm text-muted-foreground">
        You will choose your password from the link we email you, then set up two-factor
        authentication before the employer area opens.
      </p>
      <SubmitButton state={state}>Register organization</SubmitButton>
    </form>
  );
}
