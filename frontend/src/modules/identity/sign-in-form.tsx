"use client";

import { hardNavigate } from "@/lib/hard-navigate";
import Link from "next/link";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { ApiError, api } from "@/lib/api/client";
import { destinationAfterSignIn, safeNextPath } from "@/lib/auth/access";
import type { Me } from "@/lib/auth/types";
import { FormError, SubmitButton, TextField, useFormAction, value } from "./form-kit";

export function SignInForm({ next }: { next: string | null }) {
  const [unverified, setUnverified] = useState(false);
  const { state, onSubmit } = useFormAction(async (data) => {
    setUnverified(false);
    try {
      const { user } = await api.post<{ user: Me }>("/auth/login", {
        email: value(data, "email"),
        password: value(data, "password"),
      });
      hardNavigate(destinationAfterSignIn(user, safeNextPath(next)));
    } catch (error) {
      if (error instanceof ApiError && error.code === "email_not_verified") setUnverified(true);
      throw error;
    }
  });
  return (
    <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
      <FormError state={state} />
      {unverified && (
        <Alert tone="info">
          Check your inbox for the verification link, or{" "}
          <Link className="underline" href="/verify-email">
            send a new one
          </Link>
          .
        </Alert>
      )}
      <TextField
        id="sign-in-email"
        field="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        state={state}
      />
      <TextField
        id="sign-in-password"
        field="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        required
        state={state}
      />
      <SubmitButton state={state}>Sign in</SubmitButton>
      <Link className="text-body-sm text-primary underline" href="/password-reset">
        Forgot your password?
      </Link>
    </form>
  );
}
