"use client";

import { useState, type SubmitEvent, type ReactNode } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { describedBy, Field, Input, type InputProps } from "@/components/ui/field";
import { ApiError } from "@/lib/api/client";

export interface FormState {
  readonly pending: boolean;
  readonly error: string | null;
  readonly fields: Record<string, string[]>;
}

const MESSAGES: Record<string, string> = {
  throttled: "Too many attempts. Wait a while and try again.",
  csrf_failed: "Your session expired. Reload the page and try again.",
  network_error: "The service could not be reached. Check your connection and try again.",
  server_error: "Something went wrong on our side. Try again later.",
};

/** Message for an error, preferring the backend's own message for known auth errors. */
export function messageFor(error: unknown): string {
  if (error instanceof ApiError) return MESSAGES[error.code] ?? error.message;
  return MESSAGES.server_error ?? "Something went wrong.";
}

/** A client-side validation failure for one or more fields. */
export class FieldErrors extends Error {
  readonly fields: Record<string, string[]>;

  constructor(fields: Record<string, string[]>) {
    super("Invalid fields");
    this.fields = fields;
  }
}

/** Runs `action` on submit, tracking pending state and errors. */
export function useFormAction(action: (data: FormData) => Promise<void>) {
  const [state, setState] = useState<FormState>({ pending: false, error: null, fields: {} });
  async function run(form: HTMLFormElement) {
    setState({ pending: true, error: null, fields: {} });
    try {
      await action(new FormData(form));
      setState((current) => ({ ...current, pending: false }));
    } catch (error) {
      if (error instanceof FieldErrors) {
        setState({ pending: false, error: null, fields: error.fields });
        return;
      }
      setState({
        pending: false,
        error: messageFor(error),
        fields: error instanceof ApiError ? error.fields : {},
      });
    }
  }
  function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(event.currentTarget);
  }
  return { state, onSubmit };
}

export function FormError({ state }: { state: FormState }) {
  if (!state.error) return null;
  return (
    <Alert tone="error" live="alert">
      {state.error}
    </Alert>
  );
}

export function TextField({
  id,
  label,
  description,
  state,
  field,
  ...input
}: InputProps & {
  id: string;
  label: string;
  description?: ReactNode;
  state: FormState;
  /** Backend field name whose errors are shown here. */
  field: string;
}) {
  const error = state.fields[field]?.join(" ");
  return (
    <Field id={id} label={label} description={description} error={error} required={input.required}>
      <Input
        id={id}
        name={field}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, { description, error })}
        {...input}
      />
    </Field>
  );
}

export function SubmitButton({ state, children }: { state: FormState; children: ReactNode }) {
  return (
    <Button type="submit" variant="primary" disabled={state.pending} aria-disabled={state.pending}>
      {state.pending ? "Please wait…" : children}
    </Button>
  );
}

export function value(data: FormData, name: string): string {
  const raw = data.get(name);
  return typeof raw === "string" ? raw : "";
}
