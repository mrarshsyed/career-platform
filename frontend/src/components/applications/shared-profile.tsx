/**
 * Renders an application's shared data (`application-snapshot-v1`) in full. The review
 * step and the stored application use this same view, so the candidate sees exactly
 * the data that is (or was) shared, not a summary of it. Employers (Package 5C) see the
 * stored application through the same view.
 */
import type { ReactNode } from "react";
import type { SharedEntry, SharedProfile } from "@/lib/applications/types";

export const SECTION_LABEL: Record<string, string> = {
  headline: "Headline",
  summary: "Summary",
  phone: "Phone",
  experience: "Experience",
  education: "Education",
  skills: "Skills",
  languages: "Languages",
  certifications: "Certifications",
};

function text(value: SharedEntry[string] | undefined): string {
  return typeof value === "string" ? value : "";
}

function period(entry: SharedEntry, start: string, end: string): string {
  const from = text(entry[start]);
  const to = entry.is_current === true ? "Present" : text(entry[end]);
  return [from, to].filter(Boolean).join(" to ");
}

function join(...parts: string[]): string {
  return parts.filter(Boolean).join(" · ");
}

function Section({
  title,
  empty,
  children,
}: {
  readonly title: string;
  readonly empty: boolean;
  readonly children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-1">
      <h3 className="text-label-lg">{title}</h3>
      {empty ? <p className="text-body-sm text-muted-foreground">Nothing shared.</p> : children}
    </section>
  );
}

function Entries({
  entries,
  render,
}: {
  readonly entries: readonly SharedEntry[];
  readonly render: (entry: SharedEntry) => { title: string; detail: string; body?: string };
}) {
  return (
    <ul className="flex flex-col gap-2">
      {entries.map((entry, index) => {
        const { title, detail, body } = render(entry);
        return (
          // The snapshot is immutable, so its order is a stable key.
          <li key={index} className="text-body-sm">
            <p className="font-medium">{title}</p>
            {detail && <p className="text-muted-foreground">{detail}</p>}
            {body && <p className="whitespace-pre-line">{body}</p>}
          </li>
        );
      })}
    </ul>
  );
}

function named(entry: SharedEntry): { title: string; detail: string } {
  return { title: text(entry.name), detail: text(entry.proficiency) };
}

export function SharedProfileView({ shared }: { readonly shared: SharedProfile }) {
  const { contact } = shared;
  return (
    <div className="flex flex-col gap-4">
      <Section title="Contact" empty={false}>
        <dl className="text-body-sm grid grid-cols-[auto_1fr] gap-x-3">
          <dt className="text-muted-foreground">Name</dt>
          <dd>{contact.full_name}</dd>
          <dt className="text-muted-foreground">Email</dt>
          <dd>{contact.email}</dd>
          <dt className="text-muted-foreground">Phone</dt>
          <dd>{contact.phone || "Not shared"}</dd>
          <dt className="text-muted-foreground">Location</dt>
          <dd>{join(contact.city, contact.country) || "Not shared"}</dd>
        </dl>
      </Section>
      <Section title="Headline" empty={!shared.headline}>
        <p className="text-body-sm">{shared.headline}</p>
      </Section>
      <Section title="Summary" empty={!shared.summary}>
        <p className="text-body-sm whitespace-pre-line">{shared.summary}</p>
      </Section>
      <Section title="Experience" empty={shared.experience.length === 0}>
        <Entries
          entries={shared.experience}
          render={(e) => ({
            title: join(text(e.title), text(e.company)),
            detail: join(text(e.location), period(e, "start_month", "end_month")),
            body: text(e.description),
          })}
        />
      </Section>
      <Section title="Education" empty={shared.education.length === 0}>
        <Entries
          entries={shared.education}
          render={(e) => ({
            title: join(text(e.qualification), text(e.field_of_study)),
            detail: join(text(e.institution), period(e, "start_month", "end_month")),
            body: text(e.description),
          })}
        />
      </Section>
      <Section title="Skills" empty={shared.skills.length === 0}>
        <Entries entries={shared.skills} render={named} />
      </Section>
      <Section title="Languages" empty={shared.languages.length === 0}>
        <Entries entries={shared.languages} render={named} />
      </Section>
      <Section title="Certifications" empty={shared.certifications.length === 0}>
        <Entries
          entries={shared.certifications}
          render={(e) => ({
            title: text(e.name),
            detail: join(
              text(e.issuer),
              text(e.issued_month) && `Issued ${text(e.issued_month)}`,
              text(e.expires_month) && `Expires ${text(e.expires_month)}`,
            ),
          })}
        />
      </Section>
      {shared.cover_note && (
        <Section title="Cover note" empty={false}>
          <p className="text-body-sm whitespace-pre-line">{shared.cover_note}</p>
        </Section>
      )}
    </div>
  );
}
