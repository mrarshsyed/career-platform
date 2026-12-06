"use client";

/**
 * Add, edit and remove entries of one profile section. Every change is saved to
 * the server immediately (`/me/profile/{section}`), so leaving the page loses
 * nothing. Shared by onboarding and the Career Profile page.
 */
import { useEffect, useId, useRef, useState, type SubmitEvent } from "react";
import { Icon, type IconName } from "@/components/icons/icons";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/choice";
import { describedBy, Field, Input, Select, Textarea } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { candidateApi, type SectionName } from "./api";
import { fieldErrors, messageFor } from "./errors";

type Kind = "text" | "month" | "textarea" | "select" | "checkbox";

interface FieldSpec {
  readonly name: string;
  readonly label: string;
  readonly kind: Kind;
  readonly required?: boolean;
  readonly maxLength?: number;
  readonly options?: readonly (readonly [string, string])[];
  readonly wide?: boolean;
}

const SKILL_LEVELS = [
  ["beginner", "Beginner"],
  ["intermediate", "Intermediate"],
  ["advanced", "Advanced"],
  ["expert", "Expert"],
] as const;

const LANGUAGE_LEVELS = [
  ["elementary", "Elementary"],
  ["limited_working", "Limited working"],
  ["professional_working", "Professional working"],
  ["full_professional", "Full professional"],
  ["native", "Native or bilingual"],
] as const;

export const SECTION_FIELDS: Record<SectionName, readonly FieldSpec[]> = {
  experience: [
    { name: "title", label: "Job title", kind: "text", required: true, maxLength: 120 },
    { name: "company", label: "Company", kind: "text", required: true, maxLength: 120 },
    { name: "location", label: "Location", kind: "text", maxLength: 100 },
    { name: "start_month", label: "Start month", kind: "month", required: true },
    { name: "end_month", label: "End month", kind: "month" },
    { name: "is_current", label: "I currently work here", kind: "checkbox" },
    { name: "description", label: "What you did", kind: "textarea", maxLength: 4000, wide: true },
  ],
  education: [
    { name: "institution", label: "Institution", kind: "text", required: true, maxLength: 150 },
    { name: "qualification", label: "Qualification", kind: "text", maxLength: 120 },
    { name: "field_of_study", label: "Field of study", kind: "text", maxLength: 120 },
    { name: "start_month", label: "Start month", kind: "month" },
    { name: "end_month", label: "End month", kind: "month" },
    { name: "description", label: "Details", kind: "textarea", maxLength: 2000, wide: true },
  ],
  skills: [
    { name: "name", label: "Skill", kind: "text", required: true, maxLength: 80 },
    { name: "proficiency", label: "Level", kind: "select", options: SKILL_LEVELS },
  ],
  languages: [
    { name: "name", label: "Language", kind: "text", required: true, maxLength: 60 },
    { name: "proficiency", label: "Proficiency", kind: "select", options: LANGUAGE_LEVELS },
  ],
  certifications: [
    { name: "name", label: "Certification", kind: "text", required: true, maxLength: 150 },
    { name: "issuer", label: "Issuer", kind: "text", maxLength: 150 },
    { name: "issued_month", label: "Issued", kind: "month" },
    { name: "expires_month", label: "Expires", kind: "month" },
  ],
};

export const SECTION_LABELS: Record<SectionName, { title: string; singular: string }> = {
  experience: { title: "Experience", singular: "role" },
  education: { title: "Education", singular: "qualification" },
  skills: { title: "Skills", singular: "skill" },
  languages: { title: "Languages", singular: "language" },
  certifications: { title: "Certifications", singular: "certification" },
};

export const SECTION_ICONS: Record<SectionName, IconName> = {
  experience: "briefcase",
  education: "graduation-cap",
  skills: "star",
  languages: "globe",
  certifications: "award",
};

type Entry = { readonly id: string; readonly source: string } & Record<string, unknown>;

/** Body for the API from a form: empty optional months become null. */
export function readEntry(section: SectionName, data: FormData): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  for (const spec of SECTION_FIELDS[section]) {
    if (spec.kind === "checkbox") {
      body[spec.name] = data.get(spec.name) === "on";
      continue;
    }
    const raw = data.get(spec.name);
    const value = typeof raw === "string" ? raw.trim() : "";
    body[spec.name] = spec.kind === "month" && !value ? null : value;
  }
  if (body.is_current === true) body.end_month = null;
  return body;
}

function monthText(value: unknown): string {
  if (typeof value !== "string" || !value) return "";
  const [year, month] = value.split("-");
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, 1));
  return date.toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });
}

export function entrySummary(section: SectionName, entry: Entry): { title: string; meta: string } {
  const s = (name: string) => (typeof entry[name] === "string" ? entry[name] : "");
  const range = (start: string, end: string, current = false) => {
    const from = monthText(entry[start]);
    const to = current ? "Present" : monthText(entry[end]);
    return from || to ? `${from || "?"} – ${to || "?"}` : "";
  };
  switch (section) {
    case "experience":
      return {
        title: `${s("title")} · ${s("company")}`,
        meta: [range("start_month", "end_month", entry.is_current === true), s("location")]
          .filter(Boolean)
          .join(" · "),
      };
    case "education":
      return {
        title: s("institution"),
        meta: [
          [s("qualification"), s("field_of_study")].filter(Boolean).join(", "),
          range("start_month", "end_month"),
        ]
          .filter(Boolean)
          .join(" · "),
      };
    case "certifications":
      return {
        title: s("name"),
        meta: [s("issuer"), monthText(entry.issued_month)].filter(Boolean).join(" · "),
      };
    default: {
      const options = section === "skills" ? SKILL_LEVELS : LANGUAGE_LEVELS;
      return {
        title: s("name"),
        meta: options.find(([key]) => key === s("proficiency"))?.[1] ?? "",
      };
    }
  }
}

function EntryForm({
  section,
  entry,
  onSaved,
  onCancel,
  focusOnMount = false,
}: {
  section: SectionName;
  entry?: Entry;
  onSaved: () => Promise<void>;
  onCancel?: () => void;
  /** Move focus into the form when it is opened on request. */
  focusOnMount?: boolean;
}) {
  const formId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (focusOnMount)
      formRef.current?.querySelector<HTMLElement>("input, select, textarea")?.focus();
  }, [focusOnMount]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [current, setCurrent] = useState(entry?.is_current === true);
  const { singular } = SECTION_LABELS[section];

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = readEntry(section, new FormData(form));
    setPending(true);
    setError(null);
    setErrors({});
    try {
      if (entry) await candidateApi.updateEntry(section, entry.id, body);
      else await candidateApi.addEntry(section, body);
      if (!entry) form.reset();
      setCurrent(false);
      await onSaved();
    } catch (caught) {
      setErrors(fieldErrors(caught));
      setError(messageFor(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      ref={formRef}
      onSubmit={(event) => void submit(event)}
      noValidate
      aria-label={entry ? `Edit ${singular}` : `Add a ${singular}`}
      className="border-border bg-muted/40 flex flex-col gap-4 rounded-(--card-radius) border p-4"
    >
      {error && (
        <Alert tone="error" live="alert">
          {error}
        </Alert>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {SECTION_FIELDS[section].map((spec) => {
          const id = `${formId}-${spec.name}`;
          const message = errors[spec.name]?.join(" ");
          const initial = entry?.[spec.name];
          const text = typeof initial === "string" ? initial : "";
          const control = { id, name: spec.name, "aria-invalid": message ? true : undefined };
          const described = describedBy(id, { error: message });
          if (spec.kind === "checkbox") {
            return (
              <div key={spec.name} className="sm:col-span-2">
                <Checkbox
                  name={spec.name}
                  label={spec.label}
                  checked={current}
                  onChange={(e) => {
                    setCurrent(e.currentTarget.checked);
                  }}
                />
              </div>
            );
          }
          return (
            <div key={spec.name} className={spec.wide ? "sm:col-span-2" : undefined}>
              <Field id={id} label={spec.label} error={message} required={spec.required}>
                {spec.kind === "textarea" ? (
                  <Textarea
                    {...control}
                    defaultValue={text}
                    maxLength={spec.maxLength}
                    aria-describedby={described}
                  />
                ) : spec.kind === "select" ? (
                  <Select {...control} defaultValue={text} aria-describedby={described}>
                    <option value="">Not specified</option>
                    {spec.options?.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </Select>
                ) : (
                  <Input
                    {...control}
                    type={spec.kind === "month" ? "month" : "text"}
                    placeholder={spec.kind === "month" ? "YYYY-MM" : undefined}
                    defaultValue={text}
                    maxLength={spec.maxLength}
                    required={spec.required}
                    disabled={spec.name === "end_month" && current}
                    aria-describedby={described}
                  />
                )}
              </Field>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          variant={entry ? "primary" : "secondary"}
          leadingIcon={entry ? undefined : "plus"}
          disabled={pending}
        >
          {pending ? "Saving…" : entry ? "Save changes" : `Add ${singular}`}
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}

export function SectionEditor({
  section,
  entries,
  onChanged,
  showHeading = false,
}: {
  section: SectionName;
  entries: readonly Entry[];
  onChanged: () => Promise<void>;
  /** Show the section title as a heading (Career Profile); onboarding titles the step instead. */
  showHeading?: boolean;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [returnFocus, setReturnFocus] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const { title, singular } = SECTION_LABELS[section];

  // After an entry is added the form folds away: keep keyboard focus on the
  // control that replaces it instead of losing it to the page.
  useEffect(() => {
    if (returnFocus && addButton.current) {
      addButton.current.focus();
      setReturnFocus(false);
    }
  }, [returnFocus, entries.length]);
  const compact = section === "skills" || section === "languages";

  async function remove(entry: Entry) {
    setError(null);
    try {
      await candidateApi.deleteEntry(section, entry.id);
      await onChanged();
    } catch (caught) {
      setError(messageFor(caught));
    }
  }

  return (
    <section
      id={`profile-${section}`}
      aria-label={showHeading ? undefined : title}
      aria-labelledby={showHeading ? `profile-${section}-title` : undefined}
      className="flex scroll-mt-24 flex-col gap-4"
    >
      {showHeading && (
        <h2
          id={`profile-${section}-title`}
          className="text-h5 text-foreground flex items-center gap-2"
        >
          <Icon name={SECTION_ICONS[section]} className="text-muted-foreground size-5" />
          {title}
          {entries.length > 0 && (
            <span className="text-body-sm text-muted-foreground font-normal">
              ({String(entries.length)})
            </span>
          )}
        </h2>
      )}
      {error && (
        <Alert tone="error" live="alert">
          {error}
        </Alert>
      )}
      {entries.length === 0 ? (
        <p className="text-body-md text-muted-foreground">No {title.toLowerCase()} added yet.</p>
      ) : (
        <ul
          className={cn("grid gap-3", compact && "sm:grid-cols-2")}
          aria-label={`Your ${title.toLowerCase()}`}
        >
          {entries.map((entry) => {
            const summary = entrySummary(section, entry);
            return (
              <li key={entry.id} className={cn(editing === entry.id && "sm:col-span-full")}>
                {editing === entry.id ? (
                  <EntryForm
                    section={section}
                    entry={entry}
                    focusOnMount
                    onCancel={() => {
                      setEditing(null);
                    }}
                    onSaved={async () => {
                      setEditing(null);
                      await onChanged();
                    }}
                  />
                ) : (
                  <div
                    className={cn(
                      "border-border bg-card flex items-start gap-3 rounded-(--card-radius) border",
                      compact ? "p-3" : "p-4",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300 flex shrink-0 items-center justify-center rounded-lg",
                        compact ? "size-8" : "size-10",
                      )}
                    >
                      <Icon
                        name={SECTION_ICONS[section]}
                        className={compact ? "size-4" : "size-5"}
                      />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <p className="text-label-lg text-foreground break-words">{summary.title}</p>
                      {summary.meta && (
                        <p className="text-body-sm text-muted-foreground">{summary.meta}</p>
                      )}
                      {entry.source === "cv" && (
                        <Badge tone="info" className="self-start">
                          From your CV, confirmed by you
                        </Badge>
                      )}
                    </div>
                    <div className="flex shrink-0 gap-0.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        leadingIcon="pencil"
                        onClick={() => {
                          setEditing(entry.id);
                        }}
                        aria-label={`Edit ${summary.title}`}
                      >
                        <span className="sr-only sm:not-sr-only">Edit</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        leadingIcon="trash"
                        onClick={() => void remove(entry)}
                        aria-label={`Remove ${summary.title}`}
                      >
                        <span className="sr-only sm:not-sr-only">Remove</span>
                      </Button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {entries.length === 0 || adding ? (
        <EntryForm
          section={section}
          key={`add-${singular}`}
          focusOnMount={adding}
          onCancel={
            adding
              ? () => {
                  setAdding(false);
                  setReturnFocus(true);
                }
              : undefined
          }
          onSaved={async () => {
            setAdding(false);
            setReturnFocus(true);
            await onChanged();
          }}
        />
      ) : (
        <button
          ref={addButton}
          type="button"
          onClick={() => {
            setAdding(true);
          }}
          className="border-border text-label-md text-muted-foreground hover:border-primary-300 hover:text-foreground flex items-center justify-center gap-2 rounded-(--card-radius) border border-dashed px-4 py-3 transition-colors duration-(--duration-fast)"
        >
          <Icon name="plus" className="size-4" />
          Add another {singular}
        </button>
      )}
    </section>
  );
}
