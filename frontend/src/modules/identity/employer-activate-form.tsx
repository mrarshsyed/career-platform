"use client";

import Link from "next/link";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { ApiError, api } from "@/lib/api/client";
import { FieldErrors, FormError, SubmitButton, TextField, useFormAction, value } from "./form-kit";

/** After signing in and setting up MFA, the owner lands on the verification request. */
export const AFTER_ACTIVATION = `/sign-in?next=${encodeURIComponent("/employer/verification")}`;

/**
 * Completing the link sets the first password and creates the organization (LP-6). It
 * needs a submission (POST), so a mail scanner that opens the link does not use it.
 */
export function EmployerActivateForm({
  uid,
  token,
  signup,
}: {
  uid: string | null;
  token: string | null;
  signup: string | null;
}) {
  const [result, setResult] = useState<{ kind: "activated"; name: string } | "invalid" | null>(
    null,
  );
  const complete = uid && token && signup;
  const { state, onSubmit } = useFormAction(async (data) => {
    const password = value(data, "password");
    if (password !== value(data, "confirm_password")) {
      throw new FieldErrors({ confirm_password: ["The passwords do not match."] });
    }
    try {
      const response = await api.post<{ organization: { name: string } }>(
        "/auth/employer/activate",
        { uid, token, signup, password },
      );
      setResult({ kind: "activated", name: response.organization.name });
    } catch (error) {
      if (error instanceof ApiError && error.code === "invalid_token") {
        setResult("invalid");
        return;
      }
      throw error;
    }
  });

  if (result !== null && result !== "invalid") {
    return (
      <Alert tone="success" live="status" title="Account activated">
        {result.name} is created and you are its owner. Sign in and set up two-factor authentication
        to open the employer area.{" "}
        <Link className="underline" href={AFTER_ACTIVATION}>
          Sign in
        </Link>
        .
      </Alert>
    );
  }
  if (!complete || result === "invalid") {
    return (
      <Alert tone="error" live="alert" title="This link cannot be used">
        It is invalid, has expired, was replaced by a newer request or was already used.{" "}
        <Link className="underline" href="/employer/register">
          Register again
        </Link>{" "}
        to get a new link.
      </Alert>
    );
  }
  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      <FormError state={state} />
      <TextField
        id="employer-activate-password"
        field="password"
        label="Choose a password"
        type="password"
        autoComplete="new-password"
        description="At least 12 characters. Avoid common passwords."
        minLength={12}
        required
        state={state}
      />
      <TextField
        id="employer-activate-confirm-password"
        field="confirm_password"
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        required
        state={state}
      />
      <SubmitButton state={state}>Activate account</SubmitButton>
    </form>
  );
}
