"use client";

/**
 * Career Home's getting-started panel (D-028): shown to every verified candidate in
 * every onboarding state. Onboarding never blocks the candidate area. Launch polish:
 * the reference's greeting hero and Profile Strength card (design-reference
 * `candidate/Home.tsx`), with real values only.
 */
import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import Link from "next/link";
import { Icon } from "@/components/icons/icons";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton, Spinner } from "@/components/ui/loading";
import { candidateApi, type Onboarding } from "./api";
import { messageFor } from "./errors";
import { StrengthSummary } from "./strength-summary";

export const ONBOARDING_PATH = "/career/onboarding";

const COPY: Record<Onboarding["state"], { title: string; body: string; action: string }> = {
  not_started: {
    title: "Set up your career profile",
    body: "Upload a CV or enter your details. It takes a few minutes, and you can stop and continue later on any device.",
    action: "Start setting up",
  },
  in_progress: {
    title: "Continue setting up your profile",
    body: "Your progress is saved. Pick up where you left off.",
    action: "Continue",
  },
  completed: {
    title: "Your profile is set up",
    body: "Keep it up to date as your experience grows.",
    action: "Review your profile",
  },
};

const STATE_LABEL: Record<Onboarding["state"], string> = {
  not_started: "Profile not started",
  in_progress: "Setup in progress",
  completed: "Profile set up",
};

/** The candidate's name is optional: the panel is also rendered without a session. */
export function GettingStartedPanel({ name }: { readonly name?: string } = {}) {
  const [onboarding, setOnboarding] = useState<Onboarding | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    candidateApi
      .onboarding()
      .then((data) => {
        if (active) setOnboarding(data);
      })
      .catch((caught: unknown) => {
        if (active) setError(messageFor(caught));
      });
    return () => {
      active = false;
    };
  }, []);

  if (error)
    return (
      <Alert tone="error" title="Your profile could not be loaded">
        {error}
      </Alert>
    );
  if (!onboarding)
    return (
      <Card aria-busy="true">
        <CardContent className="flex flex-col gap-3">
          <Spinner label="Loading your profile" />
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-2 w-full" />
        </CardContent>
      </Card>
    );

  const copy = COPY[onboarding.state];
  const stepHref = (step: string) => `${ONBOARDING_PATH}?step=${step}`;
  const firstName = name?.trim().split(/\s+/)[0];
  return (
    <section
      aria-labelledby="getting-started-title"
      className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start"
    >
      <div className="from-primary-700 via-secondary-800 to-primary-900 flex flex-col items-start justify-center gap-4 rounded-(--card-radius) bg-linear-to-br p-6 text-white shadow-(--card-shadow) sm:p-8">
        {firstName && <p className="text-label-lg text-white/85">Welcome back, {firstName}.</p>}
        <h2 id="getting-started-title" className="text-h2 text-white">
          {copy.title}
        </h2>
        <p className="text-body-md max-w-xl text-white/85">{copy.body}</p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-label-sm inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1">
            Profile strength {onboarding.strength.score}%
          </span>
          <span className="text-label-sm inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1">
            {STATE_LABEL[onboarding.state]}
          </span>
        </div>
        <Link
          href={onboarding.state === "completed" ? "/career/profile" : ONBOARDING_PATH}
          className="text-label-lg text-primary-800 hover:bg-primary-50 mt-1 inline-flex h-(--control-height) items-center gap-2 rounded-(--radius-md) bg-white px-(--control-padding-x) shadow-xs focus-visible:outline-white"
        >
          {copy.action}
          <Icon name="arrow-right" className="size-4" />
        </Link>
      </div>
      <Card>
        <CardContent>
          <StrengthSummary
            strength={onboarding.strength}
            headingLevel={3}
            stepHref={onboarding.state === "not_started" ? undefined : stepHref}
          />
        </CardContent>
      </Card>
    </section>
  );
}
