/**
 * The candidate's review of an extraction draft, and the confirm body built from it
 * (docs/package-3/CV_PIPELINE.md). Only accepted items are sent; a conflicting
 * personal value is sent only when the candidate chose to replace the confirmed one.
 */
import type { ConfirmBody, Draft, DraftItem, DraftSection, PersonalField } from "./documents-api";
import { SECTION_FIELDS } from "./section-editor";

export const PERSONAL_FIELDS: readonly PersonalField[] = [
  "full_name",
  "headline",
  "city",
  "country",
  "phone",
  "summary",
];

export const DRAFT_SECTIONS: readonly DraftSection[] = [
  "experience",
  "education",
  "skills",
  "languages",
  "certifications",
];

export interface PersonalChoice {
  readonly value: string;
  readonly accept: boolean;
  /** For a conflict: replace the confirmed value with this one. */
  readonly replace: boolean;
  readonly current: string | null;
}

export interface ItemChoice {
  readonly accept: boolean;
  readonly values: Record<string, unknown>;
}

export interface Review {
  readonly personal: Partial<Record<PersonalField, PersonalChoice>>;
  readonly sections: Record<DraftSection, Record<string, ItemChoice>>;
}

function itemValues(section: DraftSection, item: DraftItem): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const spec of SECTION_FIELDS[section]) {
    if (spec.name === "position") continue;
    const raw = item[spec.name];
    values[spec.name] = spec.kind === "checkbox" ? raw === true : (raw ?? "");
  }
  return values;
}

/** Defaults: every extracted item accepted; conflicting personal values kept as they are. */
export function initialReview(draft: Draft): Review {
  const conflicts = new Map(draft.conflicts.map((c) => [c.field, c.current]));
  const personal: Review["personal"] = {};
  for (const field of PERSONAL_FIELDS) {
    const value = draft.data.personal[field];
    if (!value) continue;
    const current = conflicts.get(field) ?? null;
    personal[field] = { value, accept: current === null, replace: false, current };
  }
  const sections = {} as Review["sections"];
  for (const section of DRAFT_SECTIONS) {
    sections[section] = {};
    for (const item of draft.data[section]) {
      sections[section][item.item_id] = { accept: true, values: itemValues(section, item) };
    }
  }
  return { personal, sections };
}

/**
 * After a `stale_revision` refusal: the review of the refreshed draft, keeping the
 * candidate's choices. Accept/reject and edits carry over by item and field. A choice to
 * replace a confirmed value carries over only if that value did not change; a value that
 * now conflicts with newer profile data is kept as it is until the candidate chooses again.
 */
export function mergeReview(previous: Review, fresh: Draft): Review {
  const next = initialReview(fresh);
  const personal: Review["personal"] = {};
  for (const field of PERSONAL_FIELDS) {
    const base = next.personal[field];
    if (!base) continue;
    const old = previous.personal[field];
    if (!old) {
      personal[field] = base;
      continue;
    }
    const chosen = old.current === null ? old.accept : old.replace;
    personal[field] = {
      ...base,
      value: old.value,
      accept: base.current === null ? chosen : false,
      replace: base.current !== null && old.current === base.current && old.replace,
    };
  }
  const sections = {} as Review["sections"];
  for (const section of DRAFT_SECTIONS) {
    sections[section] = {};
    for (const [itemId, choice] of Object.entries(next.sections[section])) {
      sections[section][itemId] = previous.sections[section][itemId] ?? choice;
    }
  }
  return { personal, sections };
}

function bodyValue(kind: string, value: unknown): unknown {
  if (kind === "checkbox") return value === true;
  const text = typeof value === "string" ? value.trim() : "";
  return kind === "month" && !text ? null : text;
}

export function buildConfirmBody(review: Review, profileRevision: number): ConfirmBody {
  const body: ConfirmBody = { profile_revision: profileRevision };
  const personal: Partial<Record<PersonalField, string>> = {};
  const replace: PersonalField[] = [];
  for (const field of PERSONAL_FIELDS) {
    const choice = review.personal[field];
    if (!choice) continue;
    const value = choice.value.trim();
    if (!value) continue;
    if (choice.current !== null) {
      if (!choice.replace) continue; // keep the confirmed value: send nothing
      replace.push(field);
    } else if (!choice.accept) {
      continue;
    }
    personal[field] = value;
  }
  if (Object.keys(personal).length) body.personal = personal;
  if (replace.length) body.replace = replace;
  for (const section of DRAFT_SECTIONS) {
    const accepted = Object.entries(review.sections[section])
      .filter(([, choice]) => choice.accept)
      .map(([itemId, choice]) => {
        const item: Record<string, unknown> = { item_id: itemId };
        for (const spec of SECTION_FIELDS[section]) {
          if (spec.name === "position") continue;
          item[spec.name] = bodyValue(spec.kind, choice.values[spec.name]);
        }
        if (item.is_current === true) item.end_month = null;
        return item;
      });
    if (accepted.length) body[section] = accepted;
  }
  return body;
}

export function acceptedCount(review: Review): number {
  return DRAFT_SECTIONS.reduce(
    (total, section) =>
      total + Object.values(review.sections[section]).filter((choice) => choice.accept).length,
    0,
  );
}
