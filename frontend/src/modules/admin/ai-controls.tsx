"use client";

/**
 * AI controls and usage (Package 6C). Authorized administrators (platform admin, MFA
 * and the `manage_ai` grant, all enforced by the backend on every request) see the
 * effective gateway state, turn the emergency switch on or off, change the supported
 * monthly token limits and read usage by AI feature from the gateway ledger.
 * Administrators without the grant see a notice and no data.
 * Contract: docs/package-6c/API_V1.md.
 */
import { useCallback, useEffect, useState, type SubmitEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/field";
import { LoadingState } from "@/components/ui/loading";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/table";
import { api, ApiError } from "@/lib/api/client";
import { formatDate } from "@/lib/jobs/labels";

interface Person {
  readonly id: string;
  readonly full_name: string;
}

export interface GatewayState {
  readonly effective_enabled: boolean;
  readonly blocked_by: "configuration" | "emergency_switch" | null;
  readonly configuration: {
    readonly enabled: boolean;
    readonly gateway_enabled_setting: boolean;
    readonly provider: string;
    readonly simulated: boolean;
  };
  readonly emergency_switch: {
    readonly enabled: boolean;
    readonly reason: string;
    readonly updated_at: string | null;
    readonly updated_by: Person | null;
  };
}

export interface BudgetFigures {
  readonly month: string;
  readonly set: boolean;
  readonly limit_tokens: number | null;
  readonly used_tokens: number;
  readonly reserved_tokens: number;
  readonly remaining_tokens: number;
  readonly over_limit: boolean;
}

export interface Limits {
  readonly reset: { readonly period: "calendar_month_utc"; readonly next_reset_at: string };
  readonly platform_monthly: {
    readonly applies_to: "global";
    readonly shared_across_features: true;
    readonly months: (BudgetFigures & { readonly current: boolean })[];
  };
  readonly candidate_monthly: {
    readonly applies_to: "each_candidate";
    readonly shared_across_features: true;
    readonly effective_tokens: number;
    readonly admin_tokens: number | null;
    readonly environment_tokens: number;
    readonly source: "admin" | "environment";
    readonly applies_from: "budgets_created_after_change";
  };
  readonly per_feature: [];
}

interface Figures {
  readonly requests: number;
  readonly succeeded: number;
  readonly refused: {
    readonly gateway_disabled: number;
    readonly budget_exhausted: number;
    readonly other: number;
  };
  readonly failed: {
    readonly timeout: number;
    readonly provider_error: number;
    readonly invalid_output: number;
  };
  readonly in_progress: number;
  readonly tokens: {
    readonly input: number;
    readonly output: number;
    readonly charged: number;
    readonly reserved: number;
  };
}

export interface FeatureUsage extends Figures {
  readonly task: string;
  readonly label: string | null;
  readonly registered: boolean;
  readonly enabled_in_code: boolean | null;
  readonly max_output_tokens: number | null;
  readonly budget: "shared";
}

export interface Usage {
  readonly month: string;
  readonly features: FeatureUsage[];
  readonly totals: Figures;
  readonly budgets: {
    readonly platform: BudgetFigures & { readonly shared_across_features: true };
    readonly candidates: {
      readonly shared_across_features: true;
      readonly count: number;
      readonly used_tokens: number;
      readonly reserved_tokens: number;
      readonly exhausted: number;
    };
  };
}

export interface Change {
  readonly event: "gateway_enabled" | "gateway_disabled" | "budget_set" | "candidate_limit_set";
  readonly at: string;
  readonly actor: Person | null;
  readonly source: string | null;
  readonly period: string | null;
  readonly reason: string | null;
  readonly changes: Record<string, [unknown, unknown]>;
}

export interface AiOverview {
  readonly gateway: GatewayState;
  readonly limits: Limits;
  readonly usage: Usage;
  readonly recent_changes: Change[];
}

const BASE = "/admin/ai";

export const aiControlsApi = {
  get: (month?: string) => api.get<AiOverview>(month ? `${BASE}?month=${month}` : BASE),
  setSwitch: (enabled: boolean, reason: string) =>
    api.put<AiOverview>(`${BASE}/gateway`, { enabled, reason }),
  setPlatformLimit: (month: string, limitTokens: number) =>
    api.put<AiOverview>(`${BASE}/limits/platform`, { month, limit_tokens: limitTokens }),
  setCandidateLimit: (limitTokens: number | null) =>
    api.put<AiOverview>(`${BASE}/limits/candidate`, { limit_tokens: limitTokens }),
};

const numberFormat = new Intl.NumberFormat("en-GB");

export function tokens(value: number | null): string {
  return value === null ? "—" : numberFormat.format(value);
}

/** "2026-12" → "December 2026" (UTC calendar month). */
export function monthName(month: string): string {
  const [year, m] = month.split("-").map(Number);
  return new Date(Date.UTC(year ?? 1970, (m ?? 1) - 1, 1)).toLocaleDateString("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** The given month and the eleven before it, newest first. */
export function recentMonths(current: string, count = 12): string[] {
  const [year, m] = current.split("-").map(Number);
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(Date.UTC(year ?? 1970, (m ?? 1) - 1 - i, 1));
    return `${String(d.getUTCFullYear())}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  });
}

function isPermissionDenied(error: unknown): boolean {
  return error instanceof ApiError && error.code === "permission_denied";
}

export function errorText(error: unknown): string {
  if (!(error instanceof ApiError)) return "Something went wrong. Try again later.";
  if (error.code === "invalid_request") {
    const first = Object.values(error.fields).flat()[0];
    return typeof first === "string" ? first : error.message;
  }
  return error.message;
}

const PROVIDER_LABEL: Record<string, string> = {
  test: "Test provider (simulated answers)",
  kimi: "Kimi",
  disabled: "None (disabled)",
};

const CHANGE_LABEL: Record<Change["event"], string> = {
  gateway_enabled: "Emergency switch turned on",
  gateway_disabled: "Emergency switch turned off",
  budget_set: "Platform budget set",
  candidate_limit_set: "Candidate budget changed",
};

function describeValue(key: string, value: unknown): string {
  if (value === null || value === undefined) {
    if (key === "candidate_monthly_tokens") return "environment value";
    if (key === "limit_tokens") return "not set";
    return "—";
  }
  if (typeof value === "boolean") return value ? "on" : "off";
  if (typeof value === "number") return `${tokens(value)} tokens`;
  if (typeof value === "string") return value === "" ? "(none)" : `“${value}”`;
  return JSON.stringify(value);
}

const FIELD_LABEL: Record<string, string> = {
  enabled: "Switch",
  reason: "Reason",
  limit_tokens: "Limit",
  candidate_monthly_tokens: "Candidate budget",
};

type Feedback = { tone: "success" | "error"; text: string } | null;

function StateBadge({ on, label }: { readonly on: boolean; readonly label?: string }) {
  return <Badge tone={on ? "success" : "error"}>{label ?? (on ? "On" : "Off")}</Badge>;
}

function GatewayCard({
  gateway,
  busy,
  onSwitch,
}: {
  readonly gateway: GatewayState;
  readonly busy: boolean;
  readonly onSwitch: (enabled: boolean, reason: string) => Promise<boolean>;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const target = !gateway.emergency_switch.enabled;
  const actionLabel = target ? "Turn emergency switch on" : "Turn emergency switch off";
  const { configuration, emergency_switch: control } = gateway;

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reason.trim()) {
      setError("Give a reason for the change.");
      return;
    }
    setError(null);
    setConfirming(true);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">Gateway state</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="flex items-center gap-2 text-body-lg">
          <span>AI requests are</span>
          <StateBadge
            on={gateway.effective_enabled}
            label={gateway.effective_enabled ? "Enabled" : "Disabled"}
          />
        </p>
        {gateway.blocked_by === "configuration" && (
          <Alert tone="warning" title="Disabled by the environment configuration">
            The deployment configuration turns the AI gateway off. The emergency switch cannot
            enable it; only an operator changing the configuration can.
          </Alert>
        )}
        {gateway.blocked_by === "emergency_switch" && (
          <Alert tone="warning" title="Disabled by the emergency switch">
            New AI requests are refused before any provider is called.
          </Alert>
        )}
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[max-content_1fr]">
          <dt className="text-muted-foreground">Environment configuration</dt>
          <dd className="flex flex-wrap items-center gap-2">
            <StateBadge on={configuration.enabled} />
            <span>
              Provider: {PROVIDER_LABEL[configuration.provider] ?? configuration.provider}
            </span>
          </dd>
          <dt className="text-muted-foreground">Emergency switch</dt>
          <dd className="flex flex-wrap items-center gap-2">
            <StateBadge on={control.enabled} />
            {control.reason && <span>Reason: {control.reason}</span>}
            {control.updated_at && (
              <span className="text-muted-foreground">
                Changed {formatDate(control.updated_at)}
                {control.updated_by ? ` by ${control.updated_by.full_name}` : " by an operator"}
              </span>
            )}
          </dd>
        </dl>
        <form className="flex flex-wrap items-end gap-3" onSubmit={submit} noValidate>
          <Field
            id="switch-reason"
            label="Reason for the change"
            error={error}
            required
            className="min-w-64 flex-1"
          >
            <Input
              id="switch-reason"
              value={reason}
              maxLength={200}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "switch-reason-error" : undefined}
              onChange={(e) => {
                setReason(e.target.value);
              }}
            />
          </Field>
          <Button type="submit" variant={target ? "primary" : "destructive"} disabled={busy}>
            {actionLabel}
          </Button>
        </form>
        <p className="text-body-sm text-muted-foreground">
          Requests already sent to the provider finish and are charged; the change applies to the
          next request.
        </p>
      </CardContent>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        tone={target ? "default" : "destructive"}
        title={target ? "Turn the emergency switch on?" : "Turn the emergency switch off?"}
        description={
          target
            ? configuration.enabled
              ? "AI requests will be accepted again, within the budgets."
              : "The environment configuration still disables the gateway, so AI requests stay refused."
            : "Every new AI request will be refused before any provider is called."
        }
        confirmLabel={actionLabel}
        onConfirm={() => {
          void onSwitch(target, reason.trim()).then((done) => {
            if (done) setReason("");
          });
        }}
      />
    </Card>
  );
}

function LimitForm({
  id,
  label,
  description,
  initial,
  submitLabel,
  busy,
  onSave,
}: {
  readonly id: string;
  readonly label: string;
  readonly description?: string;
  readonly initial: number | null;
  readonly submitLabel: string;
  readonly busy: boolean;
  readonly onSave: (value: number) => Promise<boolean>;
}) {
  const [value, setValue] = useState(initial === null ? "" : String(initial));
  const [error, setError] = useState<string | null>(null);
  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!/^\d+$/.test(trimmed)) {
      setError("Enter a whole number of tokens (0 or more).");
      return;
    }
    setError(null);
    void onSave(Number(trimmed));
  };
  return (
    <form className="flex flex-wrap items-end gap-3" onSubmit={submit} noValidate>
      <Field
        id={id}
        label={label}
        description={description}
        error={error}
        className="min-w-64 flex-1"
      >
        <Input
          id={id}
          inputMode="numeric"
          value={value}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : description ? `${id}-description` : undefined}
          onChange={(e) => {
            setValue(e.target.value);
          }}
        />
      </Field>
      <Button type="submit" disabled={busy}>
        {submitLabel}
      </Button>
    </form>
  );
}

function LimitsCard({
  limits,
  busy,
  onPlatform,
  onCandidate,
}: {
  readonly limits: Limits;
  readonly busy: boolean;
  readonly onPlatform: (month: string, value: number) => Promise<boolean>;
  readonly onCandidate: (value: number | null) => Promise<boolean>;
}) {
  const candidate = limits.candidate_monthly;
  const following = limits.platform_monthly.months.find((m) => !m.current);
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">Usage limits</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <p>
          Budgets are counted in tokens per calendar month (UTC) and reset on the first day of each
          month, with no carry-over. Next reset: {formatDate(limits.reset.next_reset_at)}. Requests
          already in progress keep the budget they reserved; a change applies to the next request.
        </p>

        <section aria-labelledby="platform-budget" className="flex flex-col gap-4">
          <h3 id="platform-budget" className="text-title-md">
            Platform budget <Badge tone="info">Global, shared by all AI features</Badge>
          </h3>
          <p className="text-muted-foreground">
            Every AI request counts against this budget. With no platform budget for a month, every
            AI request that month is refused. A limit below current usage stops new requests.
          </p>
          {following && !following.set && (
            <Alert tone="warning" title={`No platform budget for ${monthName(following.month)}`}>
              AI requests will be refused from {monthName(following.month)} until a budget is set.
            </Alert>
          )}
          <Table caption="Platform budget by month">
            <TableHead>
              <TableRow>
                <TableHeaderCell>Month</TableHeaderCell>
                <TableHeaderCell>Limit</TableHeaderCell>
                <TableHeaderCell>Used</TableHeaderCell>
                <TableHeaderCell>Reserved</TableHeaderCell>
                <TableHeaderCell>Remaining</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {limits.platform_monthly.months.map((m) => (
                <TableRow key={m.month}>
                  <TableCell className="font-medium">
                    {monthName(m.month)}
                    {m.current ? " (this month)" : " (next month)"}
                  </TableCell>
                  <TableCell>{m.set ? tokens(m.limit_tokens) : "Not set"}</TableCell>
                  <TableCell>{tokens(m.used_tokens)}</TableCell>
                  <TableCell>{tokens(m.reserved_tokens)}</TableCell>
                  <TableCell>
                    {tokens(m.remaining_tokens)}
                    {m.over_limit && (
                      <Badge tone="warning" className="ms-2">
                        Over limit
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {limits.platform_monthly.months.map((m) => (
            <LimitForm
              key={`${m.month}-${String(m.limit_tokens)}`}
              id={`platform-limit-${m.month}`}
              label={`Platform budget for ${monthName(m.month)} (tokens)`}
              initial={m.limit_tokens}
              submitLabel={`Save budget for ${monthName(m.month)}`}
              busy={busy}
              onSave={(value) => onPlatform(m.month, value)}
            />
          ))}
        </section>

        <section aria-labelledby="candidate-budget" className="flex flex-col gap-4">
          <h3 id="candidate-budget" className="text-title-md">
            Candidate budget <Badge tone="info">Per candidate, shared by all AI features</Badge>
          </h3>
          <p>
            Each candidate gets this many tokens a month, shared by CV extraction and the Career
            Agent. Current value: <strong>{tokens(candidate.effective_tokens)} tokens</strong> (
            {candidate.source === "admin" ? "set here" : "environment value"}; environment value{" "}
            {tokens(candidate.environment_tokens)}).
          </p>
          <p className="text-muted-foreground">
            A change applies to candidate budgets created after it: every candidate from next month,
            and candidates who have not used AI yet this month. Budgets already created this month
            keep their limit.
          </p>
          <LimitForm
            key={`candidate-${String(candidate.effective_tokens)}`}
            id="candidate-limit"
            label="Candidate monthly budget (tokens)"
            initial={candidate.effective_tokens}
            submitLabel="Save candidate budget"
            busy={busy}
            onSave={(value) => onCandidate(value)}
          />
          {candidate.source === "admin" && (
            <div>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => {
                  void onCandidate(null);
                }}
              >
                Use the environment value ({tokens(candidate.environment_tokens)})
              </Button>
            </div>
          )}
        </section>

        <section aria-labelledby="feature-limits" className="flex flex-col gap-2">
          <h3 id="feature-limits" className="text-title-md">
            Per-feature limits
          </h3>
          <p className="text-muted-foreground">
            No budget is set per AI feature: both budgets above are shared. Each feature has fixed
            limits in code (maximum output per request, timeout, and 20 Career Agent questions an
            hour per candidate) that cannot be changed here.
          </p>
        </section>
      </CardContent>
    </Card>
  );
}

function refusedTotal(f: Figures): number {
  return f.refused.gateway_disabled + f.refused.budget_exhausted + f.refused.other;
}

function failedTotal(f: Figures): number {
  return f.failed.timeout + f.failed.provider_error + f.failed.invalid_output;
}

function refusedDetail(f: Figures): string {
  const parts = [
    f.refused.gateway_disabled ? `${String(f.refused.gateway_disabled)} gateway off` : "",
    f.refused.budget_exhausted ? `${String(f.refused.budget_exhausted)} budget exhausted` : "",
    f.refused.other ? `${String(f.refused.other)} other` : "",
  ].filter(Boolean);
  return parts.length ? ` (${parts.join(", ")})` : "";
}

function failedDetail(f: Figures): string {
  const parts = [
    f.failed.timeout ? `${String(f.failed.timeout)} timeout` : "",
    f.failed.provider_error ? `${String(f.failed.provider_error)} provider error` : "",
    f.failed.invalid_output ? `${String(f.failed.invalid_output)} invalid output` : "",
  ].filter(Boolean);
  return parts.length ? ` (${parts.join(", ")})` : "";
}

function UsageRow({ name, figures, header }: { name: string; figures: Figures; header?: boolean }) {
  return (
    <TableRow>
      <TableCell className={header ? "font-semibold" : "font-medium"}>{name}</TableCell>
      <TableCell>{tokens(figures.requests)}</TableCell>
      <TableCell>{tokens(figures.succeeded)}</TableCell>
      <TableCell>
        {tokens(refusedTotal(figures))}
        {refusedDetail(figures)}
      </TableCell>
      <TableCell>
        {tokens(failedTotal(figures))}
        {failedDetail(figures)}
      </TableCell>
      <TableCell>{tokens(figures.in_progress)}</TableCell>
      <TableCell>{tokens(figures.tokens.input)}</TableCell>
      <TableCell>{tokens(figures.tokens.output)}</TableCell>
      <TableCell>{tokens(figures.tokens.charged)}</TableCell>
      <TableCell>Shared</TableCell>
    </TableRow>
  );
}

function UsageCard({
  usage,
  months,
  onMonth,
}: {
  readonly usage: Usage;
  readonly months: string[];
  readonly onMonth: (month: string) => void;
}) {
  const platform = usage.budgets.platform;
  const candidates = usage.budgets.candidates;
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">Usage by AI feature</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Field id="usage-month" label="Month (UTC)" className="w-56">
          <Select
            id="usage-month"
            value={usage.month}
            onChange={(e) => {
              onMonth(e.target.value);
            }}
          >
            {months.map((m) => (
              <option key={m} value={m}>
                {monthName(m)}
              </option>
            ))}
          </Select>
        </Field>
        <p className="text-muted-foreground">
          From the gateway ledger. <em>Refused</em> requests never reached a provider;{" "}
          <em>failed</em> requests reached it and were charged. Charged tokens are the provider’s
          reported usage, or the full reservation when none was reported. No cost is shown: pricing
          is not set.
        </p>
        <Table caption="Usage by AI feature">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Feature</TableHeaderCell>
              <TableHeaderCell>Requests</TableHeaderCell>
              <TableHeaderCell>Succeeded</TableHeaderCell>
              <TableHeaderCell>Refused</TableHeaderCell>
              <TableHeaderCell>Failed</TableHeaderCell>
              <TableHeaderCell>In progress</TableHeaderCell>
              <TableHeaderCell>Input tokens</TableHeaderCell>
              <TableHeaderCell>Output tokens</TableHeaderCell>
              <TableHeaderCell>Charged tokens</TableHeaderCell>
              <TableHeaderCell>Budget</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {usage.features.map((f) => (
              <UsageRow key={f.task} name={f.label ?? f.task} figures={f} />
            ))}
            <UsageRow name="All features" figures={usage.totals} header />
          </TableBody>
        </Table>
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[max-content_1fr]">
          <dt className="text-muted-foreground">Platform budget remaining (shared)</dt>
          <dd>
            {platform.set
              ? `${tokens(platform.remaining_tokens)} of ${tokens(platform.limit_tokens)} tokens`
              : "No platform budget for this month"}
          </dd>
          <dt className="text-muted-foreground">Candidate budgets (shared per candidate)</dt>
          <dd>
            {tokens(candidates.count)} candidates used AI; {tokens(candidates.used_tokens)} tokens
            used; {tokens(candidates.exhausted)} exhausted
          </dd>
        </dl>
      </CardContent>
    </Card>
  );
}

function ChangesCard({ changes }: { readonly changes: Change[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">Recent changes</CardTitle>
      </CardHeader>
      <CardContent>
        {changes.length === 0 ? (
          <p className="text-muted-foreground">No changes recorded yet.</p>
        ) : (
          <ul aria-label="Recent changes" className="flex flex-col gap-3">
            {changes.map((c, i) => (
              <li key={`${c.at}-${String(i)}`} className="flex flex-col gap-0.5">
                <span className="font-medium">
                  {CHANGE_LABEL[c.event]}
                  {c.period ? ` for ${monthName(c.period)}` : ""} by{" "}
                  {c.actor ? c.actor.full_name : "an operator command"}
                </span>
                <span className="text-body-sm text-muted-foreground">{formatDate(c.at)}</span>
                {Object.entries(c.changes).map(([key, [before, after]]) => (
                  <span key={key} className="text-body-sm">
                    {FIELD_LABEL[key] ?? key}: {describeValue(key, before)} →{" "}
                    {describeValue(key, after)}
                  </span>
                ))}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

export function AiControls() {
  const [data, setData] = useState<AiOverview | null>(null);
  const [month, setMonth] = useState<string | undefined>(undefined);
  const [denied, setDenied] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    aiControlsApi.get(month).then(
      (overview) => {
        setData(overview);
        setLoadError(null);
      },
      (error: unknown) => {
        if (isPermissionDenied(error)) setDenied(true);
        else setLoadError(errorText(error));
      },
    );
  }, [month]);
  useEffect(load, [load]);

  /** Runs a write, shows the outcome, and reloads (keeping the selected usage month). */
  const run = useCallback(
    async (work: () => Promise<AiOverview>, success: string): Promise<boolean> => {
      setBusy(true);
      setFeedback(null);
      try {
        await work();
        setFeedback({ tone: "success", text: success });
        return true;
      } catch (error) {
        if (isPermissionDenied(error)) setDenied(true);
        setFeedback({ tone: "error", text: errorText(error) });
        return false;
      } finally {
        setBusy(false);
        load();
      }
    },
    [load],
  );

  if (denied)
    return (
      <Alert tone="info" title="AI management permission required">
        AI controls and usage need the AI-management permission, which platform operators grant to
        designated administrators.
      </Alert>
    );
  if (loadError)
    return (
      <Alert tone="error" title="AI controls could not be loaded">
        {loadError}
      </Alert>
    );
  if (data === null) return <LoadingState label="Loading AI controls" />;

  const current =
    data.limits.platform_monthly.months.find((m) => m.current)?.month ?? data.usage.month;
  return (
    <div className="flex flex-col gap-6">
      {data.gateway.configuration.simulated && (
        <Alert tone="info" title="Test provider">
          This environment uses the test provider: answers are simulated and no real AI model is
          called.
        </Alert>
      )}
      {feedback && (
        <Alert tone={feedback.tone} live={feedback.tone === "error" ? "alert" : "status"}>
          {feedback.text}
        </Alert>
      )}
      <GatewayCard
        gateway={data.gateway}
        busy={busy}
        onSwitch={(enabled, reason) =>
          run(
            () => aiControlsApi.setSwitch(enabled, reason),
            enabled ? "Emergency switch turned on." : "Emergency switch turned off.",
          )
        }
      />
      <LimitsCard
        limits={data.limits}
        busy={busy}
        onPlatform={(m, value) =>
          run(
            () => aiControlsApi.setPlatformLimit(m, value),
            `Platform budget for ${monthName(m)} saved.`,
          )
        }
        onCandidate={(value) =>
          run(
            () => aiControlsApi.setCandidateLimit(value),
            value === null
              ? "Candidate budget now uses the environment value."
              : "Candidate budget saved.",
          )
        }
      />
      <UsageCard usage={data.usage} months={recentMonths(current)} onMonth={setMonth} />
      <ChangesCard changes={data.recent_changes} />
    </div>
  );
}
