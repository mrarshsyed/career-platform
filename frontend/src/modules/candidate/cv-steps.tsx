"use client";

/**
 * The CV path: upload, the security scan and extraction states, and review of the
 * extraction draft (docs/package-3/CV_PIPELINE.md). Manual entry stays available in
 * every state. `CvUploader` and `DraftReview` are also used on the Career Profile page.
 */
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
  type SubmitEvent,
} from "react";
import { Icon } from "@/components/icons/icons";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox, ChoiceGroup, Radio } from "@/components/ui/choice";
import { describedBy, Field, Input, Select, Textarea } from "@/components/ui/field";
import { Spinner } from "@/components/ui/loading";
import { ApiError } from "@/lib/api/client";
import { cn } from "@/lib/cn";
import type { Profile } from "./api";
import {
  checkFile,
  documentsApi,
  ERROR_MESSAGES,
  isSettling,
  pipelineView,
  uploadCv,
  type CvDocument,
  type Draft,
  type DraftSection,
  type PersonalField,
  type UploadHandle,
} from "./documents-api";
import { messageFor } from "./errors";
import {
  acceptedCount,
  buildConfirmBody,
  DRAFT_SECTIONS,
  initialReview,
  mergeReview,
  PERSONAL_FIELDS,
  type Review,
} from "./review-model";
import { SECTION_FIELDS, SECTION_LABELS, entrySummary } from "./section-editor";

export const POLL_MS = 2000;

export interface CvStepProps {
  readonly step: string;
  readonly profile: Profile;
  readonly onProfileChanged: () => Promise<void>;
  readonly onSwitchToManual: () => void;
  /** Move to the next step, marking this one done. */
  readonly onAdvance: () => void;
  readonly navigation: ReactNode;
  readonly onNavigate: (event: SubmitEvent<HTMLFormElement>) => void;
}

const UPLOAD_ERRORS: Record<string, string> = {
  unsupported_type: "Upload a PDF or Word (.docx) file.",
  file_empty: "The file is empty.",
  file_too_large: "The file is larger than 10 MB.",
  limit_reached: "You have reached the limit of uploaded CVs.",
  throttled:
    "You have uploaded several files today. Try again tomorrow, or enter your details manually.",
  storage_unavailable: "File storage is unavailable right now.",
  upload_cancelled: "Upload cancelled.",
};

/** Polls one document every 2 seconds while its state can still change. */
export function useDocument(initial: CvDocument | null) {
  const [document, setDocument] = useState<CvDocument | null>(initial);
  const [error, setError] = useState<string | null>(null);
  const id = document?.id;
  const settling = document ? isSettling(pipelineView(document)) : false;

  useEffect(() => {
    if (!id || !settling) return;
    let active = true;
    const timer = setInterval(() => {
      documentsApi
        .get(id)
        .then((fresh) => {
          if (active) setDocument(fresh);
        })
        .catch((caught: unknown) => {
          if (active) setError(messageFor(caught));
        });
    }, POLL_MS);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [id, settling]);

  return { document, setDocument, error };
}

const PIPELINE = [
  "Uploaded",
  "Security scan",
  "Reading your CV",
  "Ready for you to check",
] as const;

/** The real pipeline stages, in order; `active` is the index of the stage in progress. */
function PipelineProgress({ active }: { active: number }) {
  return (
    <ol aria-label="Progress" className="flex flex-col gap-2">
      {PIPELINE.map((label, index) => {
        const done = index < active;
        const current = index === active;
        return (
          <li key={label} className="text-body-sm flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className={cn(
                "flex size-5 shrink-0 items-center justify-center rounded-full border",
                done && "border-success-border bg-success-surface text-success-surface-foreground",
                current && "border-primary text-primary",
                !done && !current && "border-border",
              )}
            >
              {done ? (
                <Icon name="check" className="size-3" />
              ) : current ? (
                <Icon name="loader" className="size-3 motion-safe:animate-spin" />
              ) : null}
            </span>
            <span className={current ? "text-foreground font-medium" : "text-muted-foreground"}>
              {label}
              <span className="sr-only">{done ? " (done)" : current ? " (in progress)" : ""}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function DocumentStatus({
  document,
  onRetry,
  onReview,
  onManual,
  pending,
}: {
  document: CvDocument;
  onRetry: () => void;
  onReview?: () => void;
  onManual?: () => void;
  pending: boolean;
}) {
  const view = pipelineView(document);
  const code = document.extraction?.error_code ?? "";
  const reason = ERROR_MESSAGES[code] ?? "We could not read this file.";
  const manual = onManual ? (
    <Button type="button" variant="secondary" onClick={onManual}>
      Enter details manually
    </Button>
  ) : null;
  const name = <span className="font-medium">{document.original_name}</span>;
  switch (view) {
    case "scanning":
      return (
        <div
          className="border-border flex flex-col gap-3 rounded-(--card-radius) border p-4"
          aria-live="polite"
        >
          <Spinner label="Running a security scan on your file…" />
          <p className="text-body-sm text-muted-foreground">
            {name} · This usually takes a few seconds.
          </p>
          <PipelineProgress active={1} />
        </div>
      );
    case "extracting":
      return (
        <div
          className="border-border flex flex-col gap-3 rounded-(--card-radius) border p-4"
          aria-live="polite"
        >
          <Spinner label="Reading your CV…" />
          <p className="text-body-sm text-muted-foreground">
            {name} passed the security scan. Nothing is saved to your profile until you check it.
          </p>
          <PipelineProgress active={2} />
        </div>
      );
    case "blocked":
      return (
        <Alert tone="error" title="This file did not pass the security check" live="alert">
          <p>We will not open or show it. Upload another file or enter your details manually.</p>
          {manual && <div className="mt-3">{manual}</div>}
        </Alert>
      );
    case "failed":
    case "unavailable": {
      const remaining = document.extraction
        ? document.extraction.max_attempts - document.extraction.attempts
        : 0;
      return (
        <Alert
          tone="warning"
          title={
            view === "unavailable" ? "CV reading is not available" : "We could not read your CV"
          }
          live="alert"
        >
          <p>{reason}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {document.extraction?.retry_allowed && (
              <Button type="button" variant="primary" onClick={onRetry} disabled={pending}>
                Try again ({String(remaining)} {remaining === 1 ? "attempt" : "attempts"} left)
              </Button>
            )}
            {manual}
          </div>
        </Alert>
      );
    }
    case "review_ready":
      return (
        <Alert tone="success" title="Your CV has been read" live="status">
          <p>Check the details before anything is added to your profile.</p>
          {onReview && (
            <Button type="button" variant="primary" className="mt-3" onClick={onReview}>
              Check the details
            </Button>
          )}
        </Alert>
      );
    case "confirmed":
      return (
        <Alert tone="success" title="Details added to your profile">
          {name} · You confirmed the extracted details.
        </Alert>
      );
    case "rejected":
      return (
        <Alert tone="info" title="Extracted details discarded">
          {name} · Nothing from this file was added. The original file is kept.
        </Alert>
      );
  }
}

/** Upload one CV and follow it through scan and extraction. */
export function CvUploader({
  initial,
  onReview,
  onManual,
}: {
  initial: CvDocument | null;
  onReview?: (document: CvDocument) => void;
  onManual?: () => void;
}) {
  const inputId = useId();
  const { document, setDocument, error: pollError } = useDocument(initial);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const handle = useRef<UploadHandle | null>(null);

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    const problem = checkFile(file);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setProgress(0);
    handle.current = uploadCv(file, setProgress);
    try {
      setDocument(await handle.current.promise);
    } catch (caught) {
      const code = caught instanceof ApiError ? caught.code : "";
      setError(UPLOAD_ERRORS[code] ?? messageFor(caught));
    } finally {
      handle.current = null;
      setProgress(null);
    }
  }

  async function retry() {
    if (!document) return;
    setPending(true);
    try {
      setDocument(await documentsApi.retry(document.id));
    } catch (caught) {
      setError(messageFor(caught));
    } finally {
      setPending(false);
    }
  }

  const uploading = progress !== null;
  const view = document ? pipelineView(document) : null;
  const canUploadAnother = !uploading && (!view || !isSettling(view));
  return (
    <div className="flex flex-col gap-4">
      {error && (
        <Alert tone="error" live="alert">
          <p>{error}</p>
          {onManual && (
            <Button type="button" variant="secondary" className="mt-3" onClick={onManual}>
              Enter details manually
            </Button>
          )}
        </Alert>
      )}
      {pollError && !error && <Alert tone="warning">{pollError}</Alert>}
      {uploading && (
        <div className="flex flex-col gap-2">
          <label htmlFor={`${inputId}-progress`} className="text-label-lg text-foreground">
            Uploading…
          </label>
          <progress
            id={`${inputId}-progress`}
            className="accent-(--color-primary) h-2 w-full"
            max={1}
            value={progress}
          />
          <Button
            type="button"
            variant="ghost"
            className="self-start"
            onClick={() => {
              handle.current?.cancel();
            }}
          >
            Cancel upload
          </Button>
        </div>
      )}
      {document && !uploading && (
        <DocumentStatus
          document={document}
          pending={pending}
          onRetry={() => void retry()}
          onReview={
            onReview
              ? () => {
                  onReview(document);
                }
              : undefined
          }
          onManual={onManual}
        />
      )}
      {canUploadAnother && (
        <Field
          id={inputId}
          label={document ? "Upload a different CV" : "Choose your CV"}
          description="PDF or Word (.docx), up to 10 MB. The file stays private and is scanned for security before it is read."
        >
          {/* The native input covers the whole zone: click, keyboard and dropping a file all
              reach it, and its label and description stay those of the field. */}
          <div
            className={cn(
              "border-border bg-muted/30 relative flex flex-col items-center gap-2 rounded-(--card-radius) border-2 border-dashed px-4 text-center",
              "hover:border-primary-300 transition-colors duration-(--duration-fast)",
              "has-[:focus-visible]:outline-(length:--focus-ring-width) has-[:focus-visible]:outline-(--focus-ring-color) has-[:focus-visible]:outline-offset-(--focus-ring-offset) has-[:focus-visible]:outline-solid",
              document ? "py-5" : "py-8 sm:py-10",
            )}
          >
            <span
              aria-hidden="true"
              className="bg-card border-border text-muted-foreground flex size-11 items-center justify-center rounded-xl border"
            >
              <Icon name="upload" />
            </span>
            <span aria-hidden="true" className="text-label-lg text-foreground">
              Drop your CV here or <span className="text-link">browse files</span>
            </span>
            <span aria-hidden="true" className="text-body-sm text-muted-foreground">
              PDF or DOCX · up to 10 MB
            </span>
            <input
              id={inputId}
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              aria-describedby={describedBy(inputId, { description: true })}
              onChange={(event) => void onFile(event)}
              className="absolute inset-0 size-full cursor-pointer opacity-0"
            />
          </div>
        </Field>
      )}
    </div>
  );
}

const PERSONAL_LABELS: Record<PersonalField, string> = {
  full_name: "Full name",
  headline: "Headline",
  city: "City",
  country: "Country (code)",
  phone: "Phone",
  summary: "Summary",
};

/** Review, edit, accept or reject what was extracted, then confirm or discard. */
export function DraftReview({
  documentId,
  onDone,
  onManual,
}: {
  documentId: string;
  onDone: (outcome: "confirmed" | "rejected") => void;
  onManual?: () => void;
}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, unknown>>({});
  const [pending, setPending] = useState(false);

  const load = useCallback(async () => {
    const fresh = await documentsApi.draft(documentId);
    setDraft(fresh);
    setReview(initialReview(fresh));
  }, [documentId]);

  useEffect(() => {
    let active = true;
    documentsApi
      .draft(documentId)
      .then((fresh) => {
        if (!active) return;
        setDraft(fresh);
        setReview(initialReview(fresh));
      })
      .catch((caught: unknown) => {
        if (active) setError(messageFor(caught));
      });
    return () => {
      active = false;
    };
  }, [documentId]);

  if (error && !draft)
    return (
      <Alert tone="error" title="The extracted details could not be loaded">
        {error}
      </Alert>
    );
  if (!draft || !review) return <Spinner label="Loading the extracted details" />;
  if (draft.state !== "pending_review")
    return (
      <Alert tone="info" title="Already reviewed">
        These details were already {draft.state === "confirmed" ? "confirmed" : "discarded"}.
      </Alert>
    );

  const setPersonal = (
    field: PersonalField,
    change: Partial<Review["personal"][PersonalField] & object>,
  ) => {
    setReview((current) => {
      if (!current?.personal[field]) return current;
      return {
        ...current,
        personal: { ...current.personal, [field]: { ...current.personal[field], ...change } },
      };
    });
  };
  const setItem = (
    section: DraftSection,
    id: string,
    change: { accept?: boolean; field?: [string, unknown] },
  ) => {
    setReview((current) => {
      const item = current?.sections[section][id];
      if (!current || !item) return current;
      const values = change.field
        ? { ...item.values, [change.field[0]]: change.field[1] }
        : item.values;
      return {
        ...current,
        sections: {
          ...current.sections,
          [section]: {
            ...current.sections[section],
            [id]: { accept: change.accept ?? item.accept, values },
          },
        },
      };
    });
  };

  async function decide(action: "confirm" | "reject") {
    if (!review) return;
    setPending(true);
    setError(null);
    setErrors({});
    try {
      if (action === "confirm" && draft) {
        await documentsApi.confirm(documentId, buildConfirmBody(review, draft.profile_revision));
      } else {
        await documentsApi.reject(documentId);
      }
      onDone(action === "confirm" ? "confirmed" : "rejected");
    } catch (caught) {
      if (caught instanceof ApiError && caught.code === "stale_revision") {
        // Another device changed the profile: nothing was applied. Compare against the
        // newer data, keeping this review's choices, and let the candidate confirm again.
        const fresh = (caught.payload as { draft?: Draft } | null)?.draft;
        if (fresh) {
          setDraft(fresh);
          setReview(mergeReview(review, fresh));
        } else {
          await load();
        }
      }
      if (caught instanceof ApiError && caught.code === "draft_already_decided") {
        await load();
      }
      setErrors(caught instanceof ApiError ? caught.fields : {});
      setError(messageFor(caught));
      setPending(false);
    }
  }

  const sectionErrors = (section: DraftSection, id: string): string[] => {
    const tree = errors[section] as Record<string, Record<string, string[]>> | undefined;
    const item = tree?.[id];
    return item ? Object.entries(item).map(([field, msgs]) => `${field}: ${msgs.join(" ")}`) : [];
  };

  const personalFields = PERSONAL_FIELDS.filter((field) => review.personal[field]);
  return (
    <div className="flex flex-col gap-6">
      {draft.synthetic && (
        <Alert tone="info" title="Synthetic test output">
          These details were produced by the test reading service, not a live AI model.
        </Alert>
      )}
      <p className="text-body-md text-muted-foreground">
        Nothing is added to your profile until you confirm. Untick anything that is wrong, or edit
        it first.
      </p>
      {error && (
        <Alert tone="error" live="alert">
          {error}
        </Alert>
      )}
      {personalFields.length > 0 && (
        <section aria-labelledby="review-personal" className="flex flex-col gap-4">
          <h3 id="review-personal" className="text-h4 text-foreground">
            Personal details
          </h3>
          {personalFields.map((field) => {
            const choice = review.personal[field];
            if (!choice) return null;
            const id = `review-${field}`;
            if (choice.current !== null) {
              return (
                <ChoiceGroup
                  key={field}
                  legend={`${PERSONAL_LABELS[field]}: which value should your profile use?`}
                >
                  <Radio
                    name={id}
                    label={`Keep my current value: ${choice.current}`}
                    checked={!choice.replace}
                    onChange={() => {
                      setPersonal(field, { replace: false });
                    }}
                  />
                  <Radio
                    name={id}
                    label={`Use the value from my CV: ${choice.value}`}
                    checked={choice.replace}
                    onChange={() => {
                      setPersonal(field, { replace: true });
                    }}
                  />
                </ChoiceGroup>
              );
            }
            return (
              <div key={field} className="flex flex-col gap-2">
                <Checkbox
                  label={`Add ${PERSONAL_LABELS[field].toLowerCase()}`}
                  checked={choice.accept}
                  onChange={(event) => {
                    setPersonal(field, { accept: event.currentTarget.checked });
                  }}
                />
                <Field id={id} label={PERSONAL_LABELS[field]}>
                  {field === "summary" ? (
                    <Textarea
                      id={id}
                      value={choice.value}
                      disabled={!choice.accept}
                      onChange={(event) => {
                        setPersonal(field, { value: event.currentTarget.value });
                      }}
                    />
                  ) : (
                    <Input
                      id={id}
                      value={choice.value}
                      disabled={!choice.accept}
                      onChange={(event) => {
                        setPersonal(field, { value: event.currentTarget.value });
                      }}
                    />
                  )}
                </Field>
              </div>
            );
          })}
        </section>
      )}
      {DRAFT_SECTIONS.filter((section) => draft.data[section].length > 0).map((section) => (
        <section
          key={section}
          aria-labelledby={`review-${section}`}
          className="flex flex-col gap-3"
        >
          <h3 id={`review-${section}`} className="text-h4 text-foreground">
            {SECTION_LABELS[section].title}
          </h3>
          <ul className="flex flex-col gap-3">
            {draft.data[section].map((item) => {
              const choice = review.sections[section][item.item_id];
              if (!choice) return null;
              const summary = entrySummary(section, {
                id: item.item_id,
                source: "cv",
                ...choice.values,
              });
              const problems = sectionErrors(section, item.item_id);
              return (
                <li
                  key={item.item_id}
                  className="border-border bg-card flex flex-col gap-3 rounded-(--card-radius) border p-4"
                >
                  <Checkbox
                    label={`Add: ${summary.title}`}
                    description={summary.meta || undefined}
                    checked={choice.accept}
                    onChange={(event) => {
                      setItem(section, item.item_id, { accept: event.currentTarget.checked });
                    }}
                  />
                  {problems.length > 0 && (
                    <p className="text-body-sm text-error">{problems.join(" · ")}</p>
                  )}
                  {choice.accept && section !== "skills" && (
                    <details>
                      <summary className="text-label-md text-link cursor-pointer">
                        Edit before adding
                      </summary>
                      <div className="mt-3 grid gap-3 sm:grid-cols-2">
                        {SECTION_FIELDS[section].map((spec) => {
                          const fieldId = `${item.item_id}-${spec.name}`;
                          const value = choice.values[spec.name];
                          const set = (next: unknown) => {
                            setItem(section, item.item_id, { field: [spec.name, next] });
                          };
                          if (spec.kind === "checkbox")
                            return (
                              <div key={spec.name} className="sm:col-span-2">
                                <Checkbox
                                  label={spec.label}
                                  checked={value === true}
                                  onChange={(event) => {
                                    set(event.currentTarget.checked);
                                  }}
                                />
                              </div>
                            );
                          const text = typeof value === "string" ? value : "";
                          return (
                            <div
                              key={spec.name}
                              className={spec.wide ? "sm:col-span-2" : undefined}
                            >
                              <Field id={fieldId} label={spec.label} required={spec.required}>
                                {spec.kind === "textarea" ? (
                                  <Textarea
                                    id={fieldId}
                                    value={text}
                                    onChange={(e) => {
                                      set(e.currentTarget.value);
                                    }}
                                  />
                                ) : spec.kind === "select" ? (
                                  <Select
                                    id={fieldId}
                                    value={text}
                                    onChange={(e) => {
                                      set(e.currentTarget.value);
                                    }}
                                  >
                                    <option value="">Not specified</option>
                                    {spec.options?.map(([key, label]) => (
                                      <option key={key} value={key}>
                                        {label}
                                      </option>
                                    ))}
                                  </Select>
                                ) : (
                                  <Input
                                    id={fieldId}
                                    type={spec.kind === "month" ? "month" : "text"}
                                    value={text}
                                    onChange={(e) => {
                                      set(e.currentTarget.value);
                                    }}
                                  />
                                )}
                              </Field>
                            </div>
                          );
                        })}
                      </div>
                    </details>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => void decide("reject")}
          >
            Discard all
          </Button>
          {onManual && (
            <Button type="button" variant="ghost" onClick={onManual}>
              Enter details manually instead
            </Button>
          )}
        </div>
        <Button
          type="button"
          variant="primary"
          disabled={pending}
          onClick={() => void decide("confirm")}
        >
          {pending ? "Saving…" : `Confirm and add (${String(acceptedCount(review))} items)`}
        </Button>
      </div>
      <Badge tone="outline" className="self-start">
        From {draft.provider === "test" ? "the test reading service" : "AI-assisted reading"}
      </Badge>
    </div>
  );
}

/** The two CV-path steps inside onboarding. */
export function CvSteps({
  step,
  onProfileChanged,
  onSwitchToManual,
  onAdvance,
  navigation,
  onNavigate,
}: CvStepProps) {
  const [latest, setLatest] = useState<CvDocument | null | undefined>(undefined);

  useEffect(() => {
    let active = true;
    documentsApi
      .list()
      .then(({ documents }) => {
        if (active) setLatest(documents[0] ?? null);
      })
      .catch(() => {
        if (active) setLatest(null);
      });
    return () => {
      active = false;
    };
  }, [step]);

  if (latest === undefined) return <Spinner label="Loading your files" />;

  if (step === "upload") {
    return (
      <div className="flex flex-col gap-6">
        <CvUploader initial={latest} onReview={onAdvance} onManual={onSwitchToManual} />
        <form onSubmit={onNavigate} noValidate>
          {navigation}
        </form>
      </div>
    );
  }

  const reviewable = latest?.draft?.state === "pending_review" ? latest : null;
  return (
    <div className="flex flex-col gap-6">
      {reviewable ? (
        <DraftReview
          documentId={reviewable.id}
          onManual={onSwitchToManual}
          onDone={() => {
            void onProfileChanged().then(onAdvance);
          }}
        />
      ) : (
        <Alert tone="info" title="Nothing to check yet">
          {latest?.draft
            ? "You have already reviewed the details from your latest CV. Continue to check your profile."
            : "Upload a CV first, or enter your details manually."}
        </Alert>
      )}
      <form onSubmit={onNavigate} noValidate>
        {navigation}
      </form>
    </div>
  );
}
