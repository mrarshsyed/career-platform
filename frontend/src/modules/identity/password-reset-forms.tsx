"use client";

import Link from "next/link";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { ApiError, api } from "@/lib/api/client";
import { FieldErrors, FormError, SubmitButton, TextField, useFormAction, value } from "./form-kit";

export function PasswordResetRequestForm() {
  const [sent, setSent] = useState(false);
  const { state, onSubmit } = useFormAction(async (data) => {
    await api.post("/auth/password-reset/request", { email: value(data, "email") });
    setSent(true);
  });
  if (sent) {
    // Identical whether or not an account exists (enumeration resistance).
    return (
      <Alert tone="success" live="status" title="Check your email">
        If an account uses that address, we have sent a link to reset the password. The link expires
        in 1 hour.
      </Alert>
    );
  }
  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      <FormError state={state} />
      <TextField
        id="reset-email"
        field="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        state={state}
      />
      <SubmitButton state={state}>Send reset link</SubmitButton>
    </form>
  );
}

export function PasswordResetConfirmForm({
  uid,
  token,
}: {
  uid: string | null;
  token: string | null;
}) {
  const [done, setDone] = useState(false);
  const [invalid, setInvalid] = useState(!uid || !token);
  const { state, onSubmit } = useFormAction(async (data) => {
    const password = value(data, "new_password");
    if (password !== value(data, "confirm_password")) {
      throw new FieldErrors({ confirm_password: ["The passwords do not match."] });
    }
    try {
      await api.post("/auth/password-reset/confirm", { uid, token, new_password: password });
      setDone(true);
    } catch (error) {
      if (error instanceof ApiError && error.code === "invalid_token") {
        setInvalid(true);
        return;
      }
      throw error;
    }
  });
  if (done) {
    return (
      <Alert tone="success" live="status" title="Password set">
        You have been signed out everywhere.{" "}
        <Link className="underline" href="/sign-in">
          Sign in with your new password
        </Link>
        .
      </Alert>
    );
  }
  if (invalid) {
    return (
      <Alert tone="error" live="alert" title="This link cannot be used">
        It is invalid, has expired or was already used.{" "}
        <Link className="underline" href="/password-reset">
          Request a new link
        </Link>
        .
      </Alert>
    );
  }
  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      <FormError state={state} />
      <TextField
        id="new-password"
        field="new_password"
        label="New password"
        type="password"
        autoComplete="new-password"
        description="At least 12 characters. Avoid common passwords."
        minLength={12}
        required
        state={state}
      />
      <TextField
        id="confirm-password"
        field="confirm_password"
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        required
        state={state}
      />
      <SubmitButton state={state}>Set password</SubmitButton>
    </form>
  );
}
