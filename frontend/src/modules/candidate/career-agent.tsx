"use client";

/**
 * The read-only Career Agent (Package 4, docs/package-4/AGENT.md). Answers come
 * only from the candidate's saved profile and list the facts behind them. Nothing is
 * stored: answers live on this page only (DEC-4-3). Simulated answers from the test
 * provider are labelled. When the gateway is off, out of budget or fails, the page
 * says so and never shows an invented answer.
 */
import Link from "next/link";
import { useCallback, useEffect, useId, useState, type SubmitEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, Textarea } from "@/components/ui/field";
import { Skeleton, Spinner } from "@/components/ui/loading";
import { ApiError } from "@/lib/api/client";
import {
  careerApi,
  type AgentAnswer,
  type AgentAvailability,
  type AgentReason,
} from "./career-api";
import { SOURCE_LABEL } from "./career-shared";
import { messageFor } from "./errors";

export const REASON_TEXT: Record<AgentReason, string> = {
  ai_disabled: "The Career Agent is switched off at the moment.",
  ai_budget_exceeded: "The Career Agent has used its AI budget for this month.",
  ai_unavailable: "The Career Agent could not get an answer just now.",
  ai_invalid_output:
    "The Career Agent produced an answer that failed our checks, so it was not shown.",
};

const STATUS_TEXT: Record<AgentAnswer["evidence_status"], string> = {
  supported: "Supported by your profile",
  partial: "Partly supported by your profile",
  insufficient: "Not enough information in your profile",
};

interface Exchange {
  readonly id: number;
  readonly question: string;
  readonly answer: AgentAnswer;
}

export function CareerAgent() {
  const [availability, setAvailability] = useState<AgentAvailability | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [question, setQuestion] = useState("");
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<{ text: string; retry: boolean } | null>(null);
  const [exchanges, setExchanges] = useState<readonly Exchange[]>([]);
  const [revision, setRevision] = useState<number | null>(null);
  const fieldId = useId();
  // Revisions only increase, so keep the newest one observed from any response.
  const observe = useCallback((next: number) => {
    setRevision((current) => (current === null ? next : Math.max(current, next)));
  }, []);

  useEffect(() => {
    let active = true;
    careerApi
      .agent()
      .then((data) => {
        if (active) setAvailability(data);
      })
      .catch((caught: unknown) => {
        if (active) setLoadError(messageFor(caught));
      });
    return () => {
      active = false;
    };
  }, []);

  // Answers are tied to the profile revision they were built from; re-read it when
  // the candidate comes back (for example after editing the profile in another tab).
  useEffect(() => {
    function refresh() {
      careerApi
        .profileRevision()
        .then(observe)
        .catch(() => undefined);
    }
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
    };
  }, [observe]);

  const submit = useCallback(
    async (event: SubmitEvent<HTMLFormElement>) => {
      event.preventDefault();
      const text = question.trim();
      if (!text || pending) return;
      setPending(true);
      setFailure(null);
      try {
        const answer = await careerApi.ask(text);
        setExchanges((previous) => [{ id: Date.now(), question: text, answer }, ...previous]);
        // A slow answer may have been built from an older revision than one already
        // seen: never move the observed revision backwards, so it stays marked stale.
        observe(answer.profile_revision);
        setQuestion("");
      } catch (caught) {
        setFailure(failureFor(caught));
      } finally {
        setPending(false);
      }
    },
    [question, pending, observe],
  );

  if (loadError)
    return (
      <Alert tone="error" title="The Career Agent could not be loaded">
        {loadError}
      </Alert>
    );
  if (!availability)
    return (
      <Card aria-busy="true">
        <CardContent className="flex flex-col gap-3">
          <Spinner label="Loading the Career Agent" />
          <Skeleton className="h-24 w-full" />
        </CardContent>
      </Card>
    );

  const max = availability.limits.question_max_chars;
  return (
    <div className="flex flex-col gap-6">
      <p className="text-body-sm text-muted-foreground">
        The agent reads your saved profile to answer career questions and shows which facts it used.
        It is read-only: it cannot change your profile, apply to jobs, send messages or contact
        anyone. Your questions and answers are not saved.
      </p>
      {availability.simulated ? (
        <Alert tone="warning" title="Simulated answers">
          This environment uses a test provider, not a real AI model. Answers are generated by fixed
          rules for testing.
        </Alert>
      ) : null}
      {!availability.available ? (
        <Alert tone="info" title="The Career Agent is unavailable" live="status">
          {availability.reason ? REASON_TEXT[availability.reason] : REASON_TEXT.ai_disabled} Your
          career analysis on Career Home and Grow still works.
        </Alert>
      ) : null}
      <Card>
        <CardContent>
          <form onSubmit={(event) => void submit(event)} className="flex flex-col gap-3">
            <Field
              id={fieldId}
              label="Ask about your career"
              description={`Up to ${String(max)} characters. ${String(availability.limits.per_hour)} questions per hour.`}
            >
              <Textarea
                id={fieldId}
                value={question}
                maxLength={max}
                rows={3}
                disabled={!availability.available || pending}
                onChange={(event) => {
                  setQuestion(event.target.value);
                }}
              />
            </Field>
            <Button
              type="submit"
              className="self-start"
              disabled={!availability.available || pending || question.trim().length === 0}
            >
              {pending ? "Asking…" : "Ask"}
            </Button>
          </form>
        </CardContent>
      </Card>
      {failure ? (
        <Alert tone="error" title="No answer" live="alert">
          {failure.text}
          {failure.retry ? " You can try again." : ""}
        </Alert>
      ) : null}
      <ol className="flex flex-col gap-4" aria-label="Answers">
        {exchanges.map((exchange) => (
          <AnswerCard
            key={exchange.id}
            exchange={exchange}
            stale={revision !== null && revision !== exchange.answer.profile_revision}
          />
        ))}
      </ol>
    </div>
  );
}

function failureFor(caught: unknown): { text: string; retry: boolean } {
  if (caught instanceof ApiError) {
    if (caught.code === "agent_unavailable") {
      const reason = (caught.fields as { reason?: AgentReason } | undefined)?.reason;
      const known = reason && reason in REASON_TEXT ? reason : "ai_unavailable";
      return {
        text: REASON_TEXT[known],
        retry: known !== "ai_budget_exceeded" && known !== "ai_disabled",
      };
    }
    if (caught.code === "throttled")
      return {
        text: "You have reached the hourly limit for questions. Try again later.",
        retry: false,
      };
  }
  return { text: messageFor(caught), retry: true };
}

function AnswerCard({ exchange, stale }: { readonly exchange: Exchange; readonly stale: boolean }) {
  const { answer } = exchange;
  return (
    <li>
      <Card>
        <CardContent className="flex flex-col gap-3">
          <p className="text-body-sm text-muted-foreground">
            <span className="font-medium">You asked:</span> {exchange.question}
          </p>
          <div className="flex flex-wrap gap-2">
            {answer.simulated ? (
              <Badge tone="warning">Simulated answer: test provider, not a real AI model</Badge>
            ) : null}
            <Badge tone={answer.evidence_status === "insufficient" ? "outline" : "info"}>
              {STATUS_TEXT[answer.evidence_status]}
            </Badge>
          </div>
          <p className="whitespace-pre-line text-body text-foreground">{answer.answer}</p>
          {answer.evidence_status === "insufficient" ? (
            <p className="text-body-sm text-muted-foreground">
              Your profile does not contain enough information to answer this.{" "}
              <Link href="/career/profile" className="text-primary underline">
                Update your profile
              </Link>
            </p>
          ) : null}
          {answer.supporting_facts.length > 0 ? (
            <div className="text-body-sm text-muted-foreground">
              <span className="font-medium">Facts used:</span>
              <ul className="mt-1 flex flex-col gap-0.5">
                {answer.supporting_facts.map((fact) => (
                  <li key={fact.ref}>
                    <span className="text-foreground">{fact.label}</span> ·{" "}
                    {SOURCE_LABEL[fact.source]}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {answer.limitations ? (
            <p className="text-body-sm text-muted-foreground">Limitations: {answer.limitations}</p>
          ) : null}
          {stale ? (
            <Alert tone="warning">
              Your profile changed after this answer; ask again for an up-to-date answer.
            </Alert>
          ) : null}
        </CardContent>
      </Card>
    </li>
  );
}
