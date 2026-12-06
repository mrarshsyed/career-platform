"use client";

/**
 * Organization verification request (LP-6, DEC-L-8). Owners and admins of an
 * unverified organization send the business details the platform team checks by hand:
 * company website, trade licence number and a business contact. Sending a request does
 * not change anything else: drafts stay drafts, and publishing opens only when a
 * platform administrator verifies the organization. Document upload is not offered
 * (separate owner decision).
 */
import { useCallback, useEffect, useState } from "react";
import { LoadError } from "@/components/states/load-error";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LoadingState } from "@/components/ui/loading";
import { api, ApiError } from "@/lib/api/client";
import { formatDate } from "@/lib/jobs/labels";
import {
  FormError,
  SubmitButton,
  TextField,
  useFormAction,
  value,
} from "@/modules/identity/form-kit";

export interface VerificationRequest {
  readonly id: string;
  readonly state: "pending" | "approved" | "declined";
  readonly website: string;
  readonly trade_licence_number: string;
  readonly contact_name: string;
  readonly contact_email: string;
  readonly contact_phone: string;
  readonly submitted_at: string;
  readonly reviewed_at: string | null;
}

export interface VerificationState {
  readonly verification_status: "unverified" | "verified";
  readonly verified_at: string | null;
  readonly request: VerificationRequest | null;
  readonly permissions: { readonly submit: boolean };
}

export const verificationApi = {
  get: () => api.get<VerificationState>("/organization/verification"),
  submit: (body: Record<string, string>) =>
    api.post<VerificationState>("/organization/verification", body),
};

function loadMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : "Something went wrong. Try again later.";
}

export function OrganizationVerificationRequest() {
  const [state, setState] = useState<VerificationState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const load = useCallback(() => {
    verificationApi.get().then(
      (body) => {
        setState(body);
        setError(null);
      },
      (failure: unknown) => {
        setError(loadMessage(failure));
      },
    );
  }, []);
  useEffect(load, [load]);

  if (error)
    return (
      <LoadError
        title="Verification could not be loaded"
        message={error}
        onRetry={() => {
          setError(null);
          setState(null);
          load();
        }}
      />
    );
  if (!state) return <LoadingState label="Loading verification" />;

  if (state.verification_status === "verified") {
    return (
      <Alert tone="success" title="Your organization is verified">
        Verified on {formatDate(state.verified_at)}. Published jobs are visible to candidates until
        their closing date.
      </Alert>
    );
  }
  const request = state.request;
  return (
    <div className="flex flex-col gap-6">
      {sent && (
        <Alert tone="success" live="status" title="Request sent">
          The platform team will review it. You can keep drafting jobs meanwhile.
        </Alert>
      )}
      {request?.state === "pending" ? (
        <RequestSummary request={request} />
      ) : (
        <>
          <Alert tone="warning" title="Your organization is not verified yet">
            You can create and edit drafts. Publishing opens once the platform team has verified
            your organization.
            {request?.state === "declined" &&
              ` Your request of ${formatDate(request.submitted_at)} was not approved. Check the details and send a new one.`}
          </Alert>
          {state.permissions.submit ? (
            <RequestForm
              previous={request}
              onSent={(next) => {
                setState(next);
                setSent(true);
              }}
            />
          ) : (
            <Alert tone="info" title="Ask an owner or admin">
              Only owners and admins of your organization can request verification.
            </Alert>
          )}
        </>
      )}
    </div>
  );
}

function RequestSummary({ request }: { readonly request: VerificationRequest }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">Request waiting for review</CardTitle>
        <p className="text-body-sm text-muted-foreground">
          Sent {formatDate(request.submitted_at)}. Publishing opens once the platform team has
          verified your organization.
        </p>
      </CardHeader>
      <CardContent>
        <dl className="text-body-sm grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1">
          <dt className="text-muted-foreground">Website</dt>
          <dd className="break-all">{request.website}</dd>
          <dt className="text-muted-foreground">Trade licence number</dt>
          <dd>{request.trade_licence_number}</dd>
          <dt className="text-muted-foreground">Business contact</dt>
          <dd>{request.contact_name}</dd>
          <dt className="text-muted-foreground">Contact email</dt>
          <dd className="break-all">{request.contact_email}</dd>
          <dt className="text-muted-foreground">Contact phone</dt>
          <dd>{request.contact_phone}</dd>
        </dl>
      </CardContent>
    </Card>
  );
}

function RequestForm({
  previous,
  onSent,
}: {
  readonly previous: VerificationRequest | null;
  readonly onSent: (state: VerificationState) => void;
}) {
  const { state, onSubmit } = useFormAction(async (data) => {
    const next = await verificationApi.submit({
      website: value(data, "website"),
      trade_licence_number: value(data, "trade_licence_number"),
      contact_name: value(data, "contact_name"),
      contact_email: value(data, "contact_email"),
      contact_phone: value(data, "contact_phone"),
    });
    onSent(next);
  });
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">Request verification</CardTitle>
        <p className="text-body-sm text-muted-foreground">
          The platform team checks these details by hand before verifying your organization.
          Documents are not collected here.
        </p>
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-4" onSubmit={onSubmit} noValidate>
          <FormError state={state} />
          <TextField
            id="verification-website"
            field="website"
            label="Company website"
            type="url"
            inputMode="url"
            placeholder="https://"
            defaultValue={previous?.website}
            maxLength={200}
            required
            state={state}
          />
          <TextField
            id="verification-licence"
            field="trade_licence_number"
            label="Trade licence number"
            defaultValue={previous?.trade_licence_number}
            maxLength={64}
            required
            state={state}
          />
          <TextField
            id="verification-contact-name"
            field="contact_name"
            label="Business contact name"
            autoComplete="name"
            defaultValue={previous?.contact_name}
            maxLength={150}
            required
            state={state}
          />
          <TextField
            id="verification-contact-email"
            field="contact_email"
            label="Business contact email"
            type="email"
            autoComplete="email"
            defaultValue={previous?.contact_email}
            required
            state={state}
          />
          <TextField
            id="verification-contact-phone"
            field="contact_phone"
            label="Business contact phone"
            type="tel"
            autoComplete="tel"
            description="Include the country code, for example +971 4 000 0000."
            defaultValue={previous?.contact_phone}
            maxLength={32}
            required
            state={state}
          />
          <SubmitButton state={state}>Send verification request</SubmitButton>
        </form>
      </CardContent>
    </Card>
  );
}
