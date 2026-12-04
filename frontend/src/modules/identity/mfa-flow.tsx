"use client";

import { hardNavigate } from "@/lib/hard-navigate";
import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { LoadingState } from "@/components/ui/loading";
import { ApiError, api } from "@/lib/api/client";
import { homeFor, safeNextPath } from "@/lib/auth/access";
import type { Me } from "@/lib/auth/types";
import { FormError, SubmitButton, TextField, useFormAction, value } from "./form-kit";

interface Setup {
  readonly secret: string;
  readonly otpauth_uri: string;
  readonly qr_svg: string;
}

type Step =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "enroll"; setup: Setup | null }
  | { kind: "verify" }
  | { kind: "recovery-codes"; codes: string[]; me: Me };

/** Two-factor sign-in step for employer members and platform administrators. */
export function MfaFlow({ next }: { next: string | null }) {
  const [step, setStep] = useState<Step>({ kind: "loading" });
  const [useRecovery, setUseRecovery] = useState(false);
  const destination = (me: Me) => safeNextPath(next) ?? homeFor(me);

  useEffect(() => {
    api
      .get<Me>("/me")
      .then((me) => {
        if (!me.mfa.required || me.mfa.verified) hardNavigate(destination(me));
        else setStep(me.mfa.enrolled ? { kind: "verify" } : { kind: "enroll", setup: null });
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && error.status === 401) {
          hardNavigate(
            `/sign-in?next=${encodeURIComponent(`/mfa${next ? `?next=${encodeURIComponent(next)}` : ""}`)}`,
          );
          return;
        }
        setStep({ kind: "error", message: "We could not load your account. Try again later." });
      });
    // Runs once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const start = useFormAction(async () => {
    setStep({ kind: "enroll", setup: await api.post<Setup>("/auth/mfa/totp/setup") });
  });
  const confirm = useFormAction(async (data) => {
    const result = await api.post<{ recovery_codes: string[]; user: Me }>(
      "/auth/mfa/totp/confirm",
      { code: value(data, "code") },
    );
    setStep({ kind: "recovery-codes", codes: result.recovery_codes, me: result.user });
  });
  const verify = useFormAction(async (data) => {
    const body = useRecovery
      ? { recovery_code: value(data, "recovery_code") }
      : { code: value(data, "code") };
    const { user } = await api.post<{ user: Me }>("/auth/mfa/verify", body);
    hardNavigate(destination(user));
  });

  switch (step.kind) {
    case "loading":
      return <LoadingState label="Loading" />;
    case "error":
      return (
        <Alert tone="error" live="alert">
          {step.message}
        </Alert>
      );
    case "recovery-codes":
      return (
        <div className="flex flex-col gap-4">
          <Alert tone="warning" live="status" title="Save your recovery codes">
            Each code works once if you lose your authenticator. They are shown only now.
          </Alert>
          <ul
            aria-label="Recovery codes"
            className="bg-muted text-body-md grid grid-cols-2 gap-2 rounded-lg p-4 font-mono"
          >
            {step.codes.map((code) => (
              <li key={code}>{code}</li>
            ))}
          </ul>
          <Button
            variant="primary"
            onClick={() => {
              hardNavigate(destination(step.me));
            }}
          >
            I have saved these codes, continue
          </Button>
        </div>
      );
    case "enroll":
      if (!step.setup) {
        return (
          <form className="flex flex-col gap-4" onSubmit={start.onSubmit}>
            <p className="text-body-md text-muted-foreground">
              Your account needs two-factor authentication. You will need an authenticator app.
            </p>
            <FormError state={start.state} />
            <SubmitButton state={start.state}>Set up two-factor authentication</SubmitButton>
          </form>
        );
      }
      return (
        <form className="flex flex-col gap-4" onSubmit={confirm.onSubmit} noValidate>
          <p className="text-body-md text-muted-foreground">
            Scan the code with your authenticator app, or enter the key manually, then enter the
            6-digit code it shows.
          </p>
          {/* Rendered as an image, so the server-generated SVG cannot run script. A data URI
              needs no optimization, so next/image adds nothing here. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`data:image/svg+xml;utf8,${encodeURIComponent(step.setup.qr_svg)}`}
            alt="QR code for your authenticator app"
            width={200}
            height={200}
            className="mx-auto rounded-lg bg-white p-2"
          />
          <p className="text-body-sm text-muted-foreground break-all">
            Key: <code className="text-foreground font-mono">{step.setup.secret}</code>
          </p>
          <FormError state={confirm.state} />
          <TextField
            id="mfa-setup-code"
            field="code"
            label="6-digit code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            required
            state={confirm.state}
          />
          <SubmitButton state={confirm.state}>Confirm</SubmitButton>
        </form>
      );
    case "verify":
      return (
        <form className="flex flex-col gap-4" onSubmit={verify.onSubmit} noValidate>
          <FormError state={verify.state} />
          {useRecovery ? (
            <TextField
              key="recovery"
              id="mfa-recovery-code"
              field="recovery_code"
              label="Recovery code"
              autoComplete="off"
              required
              state={verify.state}
            />
          ) : (
            <TextField
              key="code"
              id="mfa-code"
              field="code"
              label="6-digit code from your authenticator app"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              required
              state={verify.state}
            />
          )}
          <SubmitButton state={verify.state}>Verify</SubmitButton>
          <Button
            variant="link"
            onClick={() => {
              setUseRecovery((current) => !current);
            }}
          >
            {useRecovery ? "Use your authenticator app" : "Use a recovery code"}
          </Button>
        </form>
      );
  }
}
