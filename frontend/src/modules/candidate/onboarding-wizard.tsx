"use client";

/**
 * Resumable onboarding (docs/package-3/ONBOARDING.md). Every save goes to the
 * server: facts through the profile API, the current step through
 * `PUT /me/onboarding`. Leaving and signing in on another device resumes at the
 * same step with the same data.
 */
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type SubmitEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Radio } from "@/components/ui/choice";
import { LoadingState } from "@/components/ui/loading";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/cn";
import {
  candidateApi,
  type Onboarding,
  type OnboardingPath,
  type Profile,
  type ProfileOptions,
  type SectionName,
} from "./api";
import { fieldErrors, messageFor, staleProfile } from "./errors";
import {
  CHOOSE_PATH,
  STEP_LABELS,
  STEPS,
  nextStep,
  previousStep,
  progressOf,
  resumeStep,
  stepsFor,
} from "./onboarding-steps";
import { changedValues, ProfileGroupFields, readGroup, type ProfileGroup } from "./profile-forms";
import { SectionEditor } from "./section-editor";
import { strengthLabel } from "./strength";
import { StrengthSummary } from "./strength-summary";
import { CvSteps, type CvStepProps } from "./cv-steps";
import { CvVersionsPanel } from "./cv-versions";

const GROUP_STEPS: Record<string, ProfileGroup> = {
  personal: "personal",
  preferences: "preferences",
  direction: "direction",
};

const SECTION_STEPS: Record<string, readonly SectionName[]> = {
  experience: ["experience"],
  education: ["education"],
  skills: ["skills"],
  languages: ["languages", "certifications"],
};

const STEP_INTRO: Record<string, string> = {
  choose_path: "Choose how to start. You can switch at any time without losing what you saved.",
  personal: "The basics employers see first once you choose to share your profile.",
  experience: "Add your roles, most recent first. Each one is saved as you add it.",
  education: "Add your qualifications.",
  skills: "Add the skills you would want an employer to know about.",
  languages: "Add the languages you speak and any certifications.",
  preferences: "What you are looking for. All optional.",
  direction: "Where you want your career to go next.",
  review: "Check what is still needed, then finish. You can edit everything later.",
};

type Target = "back" | "next" | "exit";

interface Loaded {
  readonly onboarding: Onboarding;
  readonly profile: Profile;
  readonly options: ProfileOptions;
}

export function OnboardingWizard() {
  const router = useRouter();
  const params = useSearchParams();
  const requested = params.get("step");
  const [data, setData] = useState<Loaded | null>(null);
  const [step, setStep] = useState<string>(CHOOSE_PATH);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [missing, setMissing] = useState<readonly string[]>([]);
  const [pending, setPending] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    let active = true;
    Promise.all([candidateApi.onboarding(), candidateApi.profile(), candidateApi.options()])
      .then(([onboarding, profile, options]) => {
        if (!active) return;
        setData({ onboarding, profile, options });
        // A link to a specific step (from Career Home) wins over the saved step, and
        // is saved in turn so another device resumes there too.
        const linked = requested && stepsFor(onboarding.path).includes(requested);
        setStep(linked ? requested : resumeStep(onboarding.path, onboarding.current_step));
        if (linked && requested !== onboarding.current_step) {
          candidateApi
            .saveProgress({ current_step: requested })
            .then((saved) => {
              if (active)
                setData((current) => (current ? { ...current, onboarding: saved } : current));
            })
            .catch(() => undefined);
        }
      })
      .catch((caught: unknown) => {
        if (active) setLoadError(messageFor(caught));
      });
    return () => {
      active = false;
    };
    // Loaded once per visit; a new link is a new navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (moved.current) heading.current?.focus();
  }, [step]);

  const setProfile = useCallback((profile: Profile) => {
    setData((current) => (current ? { ...current, profile } : current));
  }, []);

  const reloadProfile = useCallback(async () => {
    setProfile(await candidateApi.profile());
  }, [setProfile]);

  const goTo = useCallback(
    async (target: string, extra: { path?: OnboardingPath; completed?: string } = {}) => {
      const onboarding = await candidateApi.saveProgress({
        current_step: target,
        ...(extra.path ? { path: extra.path } : {}),
        ...(extra.completed ? { completed_step: extra.completed } : {}),
      });
      setData((current) => (current ? { ...current, onboarding } : current));
      moved.current = true;
      setErrors({});
      setError(null);
      setMissing([]);
      setStep(target);
    },
    [],
  );

  if (loadError)
    return (
      <Alert tone="error" title="Onboarding could not be loaded">
        {loadError}
      </Alert>
    );
  if (!data) return <LoadingState label="Loading your progress" rows={2} />;

  const { onboarding, profile, options } = data;
  const path = onboarding.path;
  const progress = progressOf(path, step);

  async function run(action: () => Promise<void>) {
    setPending(true);
    setError(null);
    setNotice(null);
    try {
      await action();
    } catch (caught) {
      const stale = staleProfile(caught);
      if (stale) setProfile(stale);
      setErrors(fieldErrors(caught));
      setError(messageFor(caught));
    } finally {
      setPending(false);
    }
  }

  async function move(target: Target) {
    if (target === "exit") {
      router.push("/career");
      return;
    }
    const destination = target === "next" ? nextStep(path, step) : previousStep(path, step);
    if (destination) await goTo(destination, target === "next" ? { completed: step } : {});
  }

  function submitter(event: SubmitEvent<HTMLFormElement>): Target {
    const value = (event.nativeEvent.submitter as HTMLButtonElement | null)?.value;
    return value === "back" || value === "exit" ? value : "next";
  }

  function onGroupSubmit(group: ProfileGroup) {
    return (event: SubmitEvent<HTMLFormElement>) => {
      event.preventDefault();
      const target = submitter(event);
      const values = changedValues(profile, readGroup(group, new FormData(event.currentTarget)));
      void run(async () => {
        if (Object.keys(values).length > 0) {
          setProfile(await candidateApi.updateProfile(profile.revision, values));
          setNotice("Saved.");
        }
        await move(target);
      });
    };
  }

  function onPathSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const chosen = new FormData(event.currentTarget).get("path");
    if (chosen !== "cv" && chosen !== "manual") {
      setErrors({ path: ["Choose one option to continue."] });
      return;
    }
    void run(() => goTo(STEPS[chosen][0] ?? "personal", { path: chosen, completed: CHOOSE_PATH }));
  }

  function onComplete() {
    void run(async () => {
      try {
        const done = await candidateApi.complete();
        setData((current) => (current ? { ...current, onboarding: done } : current));
      } catch (caught) {
        if (caught instanceof ApiError && caught.code === "profile_incomplete") {
          setMissing(caught.fields.missing ?? []);
          await reloadProfile();
          return;
        }
        throw caught;
      }
    });
  }

  const stepLink = (target: string) => (
    <Button
      type="button"
      variant="link"
      className="h-auto p-0"
      onClick={() => void run(() => goTo(target))}
    >
      {STEP_LABELS[target] ?? target}
    </Button>
  );

  function navButtons({ first = false, nextLabel = "Save and continue" } = {}) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex gap-2">
          {!first && (
            <Button type="submit" name="target" value="back" variant="outline" disabled={pending}>
              Back
            </Button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" name="target" value="exit" variant="ghost" disabled={pending}>
            Save and finish later
          </Button>
          <Button type="submit" name="target" value="next" variant="primary" disabled={pending}>
            {pending ? "Saving…" : nextLabel}
          </Button>
        </div>
      </div>
    );
  }

  function navigateOnly(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = submitter(event);
    void run(() => move(target));
  }

  const cvProps: CvStepProps = {
    step,
    profile,
    onProfileChanged: reloadProfile,
    onAdvance: () => {
      const target = nextStep(path, step);
      if (target) void run(() => goTo(target, { completed: step }));
    },
    // Switching path marks nothing done: the CV steps do not exist on the manual path.
    onSwitchToManual: () => void run(() => goTo("personal", { path: "manual" })),
    navigation: navButtons({ first: step === "upload" }),
    onNavigate: navigateOnly,
  };

  let body;
  if (step === CHOOSE_PATH) {
    body = (
      <form onSubmit={onPathSubmit} noValidate className="flex flex-col gap-5">
        <fieldset className="grid gap-3 sm:grid-cols-2">
          <legend className="sr-only">How do you want to start?</legend>
          {(
            [
              [
                "cv",
                "Upload your CV",
                "We read it and you check every detail before it is saved. PDF or Word, up to 10 MB.",
              ],
              [
                "manual",
                "Enter details yourself",
                "Fill in your profile step by step. You can generate a CV from it at the end.",
              ],
            ] as const
          ).map(([value, label, description]) => (
            <div
              key={value}
              className={cn(
                "border-border rounded-(--card-radius) border p-4",
                path === value && "border-primary",
              )}
            >
              <Radio
                name="path"
                value={value}
                label={label}
                description={description}
                defaultChecked={path === value}
              />
            </div>
          ))}
        </fieldset>
        {errors.path && <p className="text-body-sm text-error">{errors.path.join(" ")}</p>}
        <div className="flex justify-end gap-2">
          <ButtonLink href="/career" variant="ghost">
            Not now
          </ButtonLink>
          <Button type="submit" variant="primary" disabled={pending}>
            {pending ? "Saving…" : "Continue"}
          </Button>
        </div>
      </form>
    );
  } else if (step === "upload" || step === "review_extraction") {
    body = <CvSteps {...cvProps} />;
  } else if (GROUP_STEPS[step]) {
    const group = GROUP_STEPS[step];
    body = (
      <form
        key={`${step}-${String(profile.revision)}`}
        onSubmit={onGroupSubmit(group)}
        noValidate
        className="flex flex-col gap-6"
      >
        <ProfileGroupFields group={group} profile={profile} options={options} errors={errors} />
        {navButtons()}
      </form>
    );
  } else if (step in SECTION_STEPS) {
    const sections = SECTION_STEPS[step] ?? [];
    body = (
      <div className="flex flex-col gap-8">
        {sections.map((section) => (
          <div key={section} className="flex flex-col gap-3">
            {sections.length > 1 && (
              <h3 className="text-h4 text-foreground capitalize">{section}</h3>
            )}
            <SectionEditor
              section={section}
              entries={profile[section] as never}
              onChanged={reloadProfile}
            />
          </div>
        ))}
        <form onSubmit={navigateOnly} noValidate>
          {navButtons({ nextLabel: "Continue" })}
        </form>
      </div>
    );
  } else {
    const completed = onboarding.state === "completed";
    body = (
      <div className="flex flex-col gap-6">
        <StrengthSummary strength={profile.strength} headingLevel={3} />
        {missing.length > 0 && (
          <Alert tone="warning" title="A few required details are missing" live="alert">
            <ul className="mt-1 flex flex-col gap-1">
              {missing.map((key) => {
                const item = profile.strength.required.find((i) => i.key === key);
                return (
                  <li key={key}>
                    {strengthLabel(key)}
                    {item && <> — {stepLink(item.step)}</>}
                  </li>
                );
              })}
            </ul>
          </Alert>
        )}
        <section aria-labelledby="review-cv" className="flex flex-col gap-3">
          <h3 id="review-cv" className="text-h4 text-foreground">
            Your CV
          </h3>
          <CvVersionsPanel profileRevision={profile.revision} onGenerated={reloadProfile} />
        </section>
        {completed ? (
          <Alert tone="success" title="Onboarding complete" live="status">
            Your profile is saved. You can keep editing it at any time.
          </Alert>
        ) : null}
        <form onSubmit={navigateOnly} noValidate className="flex flex-wrap justify-between gap-3">
          <Button type="submit" name="target" value="back" variant="outline" disabled={pending}>
            Back
          </Button>
          {completed ? (
            <ButtonLink href="/career" variant="primary">
              Go to Career Home
            </ButtonLink>
          ) : (
            <Button type="button" variant="primary" onClick={onComplete} disabled={pending}>
              {pending ? "Finishing…" : "Finish onboarding"}
            </Button>
          )}
        </form>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {path && (
        <nav aria-label="Onboarding steps">
          <p className="text-body-sm text-muted-foreground">
            Step {String(progress.index)} of {String(progress.total)}
          </p>
          <ol className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            {STEPS[path].map((s) => (
              <li
                key={s}
                aria-current={s === step ? "step" : undefined}
                className={cn(
                  "text-body-sm",
                  s === step ? "text-foreground font-semibold" : "text-muted-foreground",
                )}
              >
                {STEP_LABELS[s]}
                {onboarding.completed_steps.includes(s) && s !== step && (
                  <span className="sr-only"> (done)</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}
      <Card>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h2 ref={heading} tabIndex={-1} className="text-h3 text-foreground outline-none">
              {STEP_LABELS[step] ?? step}
            </h2>
            {STEP_INTRO[step] && (
              <p className="text-body-md text-muted-foreground">{STEP_INTRO[step]}</p>
            )}
          </div>
          {error && (
            <Alert tone="error" live="alert">
              {error}
            </Alert>
          )}
          {notice && !error && (
            <p role="status" className="sr-only">
              {notice}
            </p>
          )}
          {body}
        </CardContent>
      </Card>
    </div>
  );
}
