"use client";

/**
 * Master data (Package 6B): occupations, skills and the links between them.
 * Authorized administrators (platform admin, MFA and the `manage_catalogue` grant,
 * all enforced by the backend on every request) create, edit, approve and retire
 * entries, record the basis of each link and see each record's audit history.
 * Administrators without the grant see a notice and no data.
 * Contract: docs/package-6b/API_V1.md.
 */
import { useCallback, useEffect, useState, type SubmitEvent } from "react";
import { EmptyState } from "@/components/states/status-state";
import { Alert } from "@/components/ui/alert";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/dialog";
import { Field, Input, SearchField, Select, Textarea } from "@/components/ui/field";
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

export type CatalogueKind = "occupations" | "skills";
export type CatalogueStatus = "draft" | "approved" | "retired";

interface Person {
  readonly id: string;
  readonly full_name: string;
}

interface Reviewed {
  readonly id: string;
  readonly status: CatalogueStatus;
  readonly revision: number;
  readonly created_at: string;
  readonly created_by: Person | null;
  readonly updated_at: string;
  readonly updated_by: Person | null;
  readonly approved_at: string | null;
  readonly approved_by: Person | null;
  readonly retired_at: string | null;
  readonly retired_by: Person | null;
}

export interface CatalogueEntry extends Reviewed {
  readonly kind: "occupation" | "skill";
  readonly name: string;
  readonly aliases: string[];
  readonly description: string;
}

interface LinkEnd {
  readonly id: string;
  readonly name: string;
  readonly status: CatalogueStatus;
}

export interface CatalogueLink extends Reviewed {
  readonly occupation: LinkEnd;
  readonly skill: LinkEnd;
  readonly basis: string;
}

export interface HistoryItem {
  readonly event: "created" | "updated" | "approved" | "retired";
  readonly at: string;
  readonly actor: Person | null;
  readonly from_status: CatalogueStatus | null;
  readonly to_status: CatalogueStatus | null;
  readonly changes: Record<string, [unknown, unknown]>;
  readonly reason: string | null;
}

export interface CatalogueEntryDetail extends CatalogueEntry {
  readonly links: CatalogueLink[];
  readonly history: HistoryItem[];
}

interface EntryList {
  readonly items: CatalogueEntry[];
  readonly truncated: boolean;
}

interface EntryInput {
  readonly name: string;
  readonly aliases: string[];
  readonly description: string;
}

const BASE = "/admin/catalogue";

export const catalogueApi = {
  list: (kind: CatalogueKind, status: CatalogueStatus | "") =>
    api.get<EntryList>(`${BASE}/${kind}${status ? `?status=${status}` : ""}`),
  /** Draft and approved skills matching a name or alias, filtered and limited on the server. */
  searchLinkableSkills: (term: string) => {
    const params = new URLSearchParams({
      status: "draft,approved",
      order: "name",
      limit: String(PICKER_LIMIT),
    });
    if (term) params.set("q", term);
    return api.get<EntryList>(`${BASE}/skills?${params.toString()}`);
  },
  get: (kind: CatalogueKind, id: string) => api.get<CatalogueEntryDetail>(`${BASE}/${kind}/${id}`),
  create: (kind: CatalogueKind, body: EntryInput) =>
    api.post<CatalogueEntry>(`${BASE}/${kind}`, body),
  update: (kind: CatalogueKind, id: string, body: EntryInput & { revision: number }) =>
    api.patch<CatalogueEntryDetail>(`${BASE}/${kind}/${id}`, body),
  act: (kind: CatalogueKind, id: string, action: "approve" | "retire", revision: number) =>
    api.post<CatalogueEntryDetail>(`${BASE}/${kind}/${id}/${action}`, { revision }),
  createLink: (occupationId: string, skillId: string, basis: string) =>
    api.post<CatalogueLink>(`${BASE}/links`, {
      occupation_id: occupationId,
      skill_id: skillId,
      basis,
    }),
  updateLink: (id: string, revision: number, basis: string) =>
    api.patch<CatalogueLink>(`${BASE}/links/${id}`, { revision, basis }),
  actOnLink: (id: string, action: "approve" | "retire", revision: number) =>
    api.post<CatalogueLink>(`${BASE}/links/${id}/${action}`, { revision }),
};

const KIND_LABEL: Record<CatalogueKind, { one: string; many: string }> = {
  occupations: { one: "occupation", many: "Occupations" },
  skills: { one: "skill", many: "Skills" },
};

const STATUS_LABEL: Record<CatalogueStatus, string> = {
  draft: "Draft",
  approved: "Approved",
  retired: "Retired",
};

const STATUS_TONE: Record<CatalogueStatus, BadgeTone> = {
  draft: "warning",
  approved: "success",
  retired: "neutral",
};

function StatusBadge({ status }: { readonly status: CatalogueStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>;
}

/** One alias per line; blank lines ignored. */
export function parseAliases(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

interface Conflict {
  readonly term: string;
  readonly name: string;
  readonly status: CatalogueStatus;
}

export function errorText(error: unknown): string {
  if (!(error instanceof ApiError)) return "Something went wrong. Try again later.";
  if (error.code === "duplicate_name") {
    const conflicts = (error.fields.conflicts ?? []) as unknown as Conflict[];
    const detail = conflicts
      .map((c) => `“${c.term}” is used by ${c.name} (${STATUS_LABEL[c.status].toLowerCase()})`)
      .join("; ");
    return detail ? `${error.message} ${detail}.` : error.message;
  }
  if (error.code === "invalid_request") {
    const first = Object.values(error.fields).flat()[0];
    return typeof first === "string" ? first : error.message;
  }
  return error.message;
}

function isPermissionDenied(error: unknown): boolean {
  return error instanceof ApiError && error.code === "permission_denied";
}

type Feedback = { tone: "success" | "error"; text: string } | null;

const EVENT_LABEL: Record<HistoryItem["event"], string> = {
  created: "Created",
  updated: "Edited",
  approved: "Approved",
  retired: "Retired",
};

function History({ items }: { readonly items: readonly HistoryItem[] }) {
  if (items.length === 0) return <p className="text-muted-foreground">No history yet.</p>;
  return (
    <ol className="flex flex-col gap-1" aria-label="History">
      {items.map((item, index) => {
        const fields = Object.keys(item.changes);
        return (
          <li key={`${item.at}-${String(index)}`} className="text-body-sm">
            <span className="font-medium">{EVENT_LABEL[item.event]}</span>
            {item.reason === "entry_retired" && " (with its occupation or skill)"}
            {item.event === "updated" && fields.length > 0 && `: ${fields.join(", ")}`} by{" "}
            {item.actor?.full_name ?? "the system"}, {formatDate(item.at)}
          </li>
        );
      })}
    </ol>
  );
}

function EntryForm({
  kind,
  idPrefix,
  initial,
  submitLabel,
  busy,
  onSubmit,
}: {
  readonly kind: CatalogueKind;
  readonly idPrefix: string;
  readonly initial: EntryInput;
  readonly submitLabel: string;
  readonly busy: boolean;
  readonly onSubmit: (input: EntryInput) => Promise<boolean>;
}) {
  const [name, setName] = useState(initial.name);
  const [aliases, setAliases] = useState(initial.aliases.join("\n"));
  const [description, setDescription] = useState(initial.description);

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    void onSubmit({ name, aliases: parseAliases(aliases), description }).then((saved) => {
      if (saved && !initial.name) {
        setName("");
        setAliases("");
        setDescription("");
      }
    });
  };

  return (
    <form className="flex flex-col gap-3" onSubmit={submit}>
      <Field id={`${idPrefix}-name`} label="Name" required>
        <Input
          id={`${idPrefix}-name`}
          value={name}
          maxLength={120}
          required
          onChange={(e) => {
            setName(e.target.value);
          }}
        />
      </Field>
      <Field
        id={`${idPrefix}-aliases`}
        label="Aliases"
        description={`Other names for this ${KIND_LABEL[kind].one}, one per line.`}
      >
        <Textarea
          id={`${idPrefix}-aliases`}
          rows={3}
          value={aliases}
          aria-describedby={`${idPrefix}-aliases-description`}
          onChange={(e) => {
            setAliases(e.target.value);
          }}
        />
      </Field>
      <Field id={`${idPrefix}-description`} label="Description">
        <Textarea
          id={`${idPrefix}-description`}
          rows={2}
          maxLength={1000}
          value={description}
          onChange={(e) => {
            setDescription(e.target.value);
          }}
        />
      </Field>
      <div>
        <Button type="submit" disabled={busy}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

function LinkRow({
  link,
  counterpart,
  busy,
  onBasis,
  onAction,
}: {
  readonly link: CatalogueLink;
  readonly counterpart: LinkEnd;
  readonly busy: boolean;
  readonly onBasis: (link: CatalogueLink, basis: string) => Promise<boolean>;
  readonly onAction: (link: CatalogueLink, action: "approve" | "retire") => void;
}) {
  const [editing, setEditing] = useState(false);
  const [basis, setBasis] = useState(link.basis);
  const open = link.status !== "retired";
  const fieldId = `basis-${link.id}`;
  return (
    <TableRow>
      <TableCell>
        <span className="font-medium">{counterpart.name}</span>{" "}
        {counterpart.status !== "approved" && <StatusBadge status={counterpart.status} />}
      </TableCell>
      <TableCell>
        {editing ? (
          <form
            className="flex flex-col gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void onBasis(link, basis).then((saved) => {
                if (saved) setEditing(false);
              });
            }}
          >
            <Field id={fieldId} label={`Basis for ${counterpart.name}`}>
              <Textarea
                id={fieldId}
                rows={2}
                maxLength={1000}
                value={basis}
                onChange={(e) => {
                  setBasis(e.target.value);
                }}
              />
            </Field>
            <div className="flex gap-2">
              <Button type="submit" size="sm" disabled={busy}>
                Save basis
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  setBasis(link.basis);
                  setEditing(false);
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        ) : (
          link.basis || <span className="text-muted-foreground">No basis recorded</span>
        )}
      </TableCell>
      <TableCell>
        <StatusBadge status={link.status} />
      </TableCell>
      <TableCell>
        {open && !editing && (
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              aria-label={`Edit basis for ${counterpart.name}`}
              onClick={() => {
                setEditing(true);
              }}
            >
              Edit basis
            </Button>
            {link.status === "draft" && (
              <Button
                size="sm"
                disabled={busy}
                aria-label={`Approve link to ${counterpart.name}`}
                onClick={() => {
                  onAction(link, "approve");
                }}
              >
                Approve
              </Button>
            )}
            <Button
              size="sm"
              variant="outline"
              disabled={busy}
              aria-label={`Retire link to ${counterpart.name}`}
              onClick={() => {
                onAction(link, "retire");
              }}
            >
              Retire
            </Button>
          </div>
        )}
      </TableCell>
    </TableRow>
  );
}

/** Skills offered by the link picker per search (server-side, name order). */
export const PICKER_LIMIT = 50;

function AddLink({
  occupation,
  busy,
  onAdd,
}: {
  readonly occupation: CatalogueEntryDetail;
  readonly busy: boolean;
  readonly onAdd: (skillId: string, basis: string) => Promise<boolean>;
}) {
  const [query, setQuery] = useState("");
  const [searched, setSearched] = useState("");
  const [result, setResult] = useState<EntryList | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [skillId, setSkillId] = useState("");
  const [basis, setBasis] = useState("");

  // Search, status filter and limit all run on the server, so an older active skill
  // is found however many newer or retired skills exist (review fix, PR #17).
  const fetchSkills = useCallback((term: string) => {
    catalogueApi.searchLinkableSkills(term).then(
      (body) => {
        setResult(body);
        setSkillId((current) => (body.items.some((s) => s.id === current) ? current : ""));
      },
      (error: unknown) => {
        setLoadError(errorText(error));
      },
    );
  }, []);
  // The panel is remounted for each occupation (keyed by ID), so this runs once.
  useEffect(() => {
    fetchSkills("");
  }, [fetchSkills]);

  const search = (term: string) => {
    setLoadError(null);
    setResult(null);
    setSearched(term);
    fetchSkills(term);
  };

  const linked = new Set(
    occupation.links.filter((l) => l.status !== "retired").map((l) => l.skill.id),
  );
  const choices = result?.items ?? [];
  const available = choices.filter((s) => !linked.has(s.id));

  return (
    <div className="flex flex-col gap-3">
      <form
        className="flex flex-wrap items-end gap-2"
        role="search"
        aria-label="Find a skill to link"
        onSubmit={(event) => {
          event.preventDefault();
          search(query.trim());
        }}
      >
        <SearchField
          id="link-skill-search"
          label="Search skills by name or alias"
          showLabel
          className="min-w-64 grow"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
          }}
        />
        <Button type="submit" variant="outline">
          Search skills
        </Button>
      </form>

      {loadError ? (
        <Alert
          tone="error"
          live="alert"
          title="Skills could not be loaded"
          action={
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                search(searched);
              }}
            >
              Try again
            </Button>
          }
        >
          {loadError}
        </Alert>
      ) : result === null ? (
        <LoadingState label="Loading skills" />
      ) : (
        <>
          <p className="text-body-sm text-muted-foreground" role="status">
            {choices.length === 0
              ? searched
                ? `No draft or approved skill matches “${searched}”.`
                : "No draft or approved skills yet. Create a skill first."
              : result.truncated
                ? `Showing the first ${String(PICKER_LIMIT)} matching skills in name order. Search to narrow the list.`
                : `${String(choices.length)} matching ${choices.length === 1 ? "skill" : "skills"}${searched ? ` for “${searched}”` : ""}.`}
          </p>
          {choices.length > 0 && (
            <form
              className="flex flex-col gap-3"
              aria-label="Link a skill"
              onSubmit={(event) => {
                event.preventDefault();
                void onAdd(skillId, basis).then((saved) => {
                  if (saved) {
                    setSkillId("");
                    setBasis("");
                  }
                });
              }}
            >
              <Field id="link-skill" label="Skill" required>
                <Select
                  id="link-skill"
                  required
                  value={skillId}
                  onChange={(e) => {
                    setSkillId(e.target.value);
                  }}
                >
                  <option value="">
                    {available.length === 0 ? "All matching skills are linked" : "Choose a skill"}
                  </option>
                  {choices.map((s) => (
                    <option key={s.id} value={s.id} disabled={linked.has(s.id)}>
                      {s.name}
                      {s.aliases.length > 0 ? ` (${s.aliases.join(", ")})` : ""}
                      {s.status === "draft" ? " – draft" : ""}
                      {linked.has(s.id) ? " – already linked" : ""}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field
                id="link-basis"
                label="Basis"
                description="Where this link comes from. Required before the link can be approved."
              >
                <Textarea
                  id="link-basis"
                  rows={2}
                  maxLength={1000}
                  value={basis}
                  aria-describedby="link-basis-description"
                  onChange={(e) => {
                    setBasis(e.target.value);
                  }}
                />
              </Field>
              <div>
                <Button type="submit" disabled={busy || available.length === 0}>
                  Add link
                </Button>
              </div>
            </form>
          )}
        </>
      )}
    </div>
  );
}

type Pending =
  | { kind: "entry"; entry: CatalogueEntryDetail }
  | { kind: "link"; link: CatalogueLink; name: string }
  | null;

function EntryDetail({
  kind,
  entry,
  busy,
  run,
  onChanged,
}: {
  readonly kind: CatalogueKind;
  readonly entry: CatalogueEntryDetail;
  readonly busy: boolean;
  readonly run: <T>(work: () => Promise<T>, success: (result: T) => string) => Promise<boolean>;
  readonly onChanged: (entry: CatalogueEntryDetail | null) => void;
}) {
  const [pending, setPending] = useState<Pending>(null);
  const label = KIND_LABEL[kind].one;
  const retired = entry.status === "retired";
  const refresh = () => catalogueApi.get(kind, entry.id).then(onChanged);

  const linkAction = (link: CatalogueLink, action: "approve" | "retire") => {
    const name = kind === "occupations" ? link.skill.name : link.occupation.name;
    if (action === "retire") {
      setPending({ kind: "link", link, name });
      return;
    }
    void run(
      () => catalogueApi.actOnLink(link.id, action, link.revision).then(refresh),
      () => `Link to ${name} approved.`,
    );
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle as="h2">
          <span className="me-2">{entry.name}</span>
          <StatusBadge status={entry.status} />
        </CardTitle>
        <p className="text-body-sm text-muted-foreground">
          ID <code>{entry.id}</code>. The ID stays the same when the {label} is renamed.
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        {retired ? (
          <dl className="flex flex-col gap-1">
            <div>
              <dt className="inline font-medium">Aliases: </dt>
              <dd className="inline">{entry.aliases.join(", ") || "—"}</dd>
            </div>
            <div>
              <dt className="inline font-medium">Description: </dt>
              <dd className="inline">{entry.description || "—"}</dd>
            </div>
            <div>
              <dt className="inline font-medium">Retired: </dt>
              <dd className="inline">
                {entry.retired_by?.full_name ?? "—"}, {formatDate(entry.retired_at)}
              </dd>
            </div>
          </dl>
        ) : (
          <EntryForm
            key={`${entry.id}-${String(entry.revision)}`}
            kind={kind}
            idPrefix="edit"
            initial={entry}
            submitLabel="Save changes"
            busy={busy}
            onSubmit={(input) =>
              run(
                () =>
                  catalogueApi
                    .update(kind, entry.id, { ...input, revision: entry.revision })
                    .then(onChanged),
                () => "Changes saved.",
              )
            }
          />
        )}
        {!retired && (
          <div className="flex flex-wrap gap-2">
            {entry.status === "draft" && (
              <Button
                disabled={busy}
                onClick={() => {
                  void run(
                    () =>
                      catalogueApi.act(kind, entry.id, "approve", entry.revision).then(onChanged),
                    () => `${entry.name} approved.`,
                  );
                }}
              >
                Approve {label}
              </Button>
            )}
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => {
                setPending({ kind: "entry", entry });
              }}
            >
              Retire {label}
            </Button>
          </div>
        )}

        <section aria-labelledby="links-heading" className="flex flex-col gap-3">
          <h3 id="links-heading" className="text-title-sm">
            {kind === "occupations" ? "Linked skills" : "Linked occupations"}
          </h3>
          {entry.links.length === 0 ? (
            <p className="text-muted-foreground">No links yet.</p>
          ) : (
            <Table caption={kind === "occupations" ? "Linked skills" : "Linked occupations"}>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>
                    {kind === "occupations" ? "Skill" : "Occupation"}
                  </TableHeaderCell>
                  <TableHeaderCell>Basis</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Action</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {entry.links.map((link) => (
                  <LinkRow
                    key={`${link.id}-${String(link.revision)}`}
                    link={link}
                    counterpart={kind === "occupations" ? link.skill : link.occupation}
                    busy={busy}
                    onAction={linkAction}
                    onBasis={(target, basis) =>
                      run(
                        () =>
                          catalogueApi.updateLink(target.id, target.revision, basis).then(refresh),
                        () => "Basis saved.",
                      )
                    }
                  />
                ))}
              </TableBody>
            </Table>
          )}
          {kind === "occupations" && !retired && (
            <AddLink
              occupation={entry}
              busy={busy}
              onAdd={(skillId, basis) =>
                run(
                  () => catalogueApi.createLink(entry.id, skillId, basis).then(refresh),
                  () => "Link added as a draft.",
                )
              }
            />
          )}
        </section>

        <section aria-labelledby="history-heading" className="flex flex-col gap-2">
          <h3 id="history-heading" className="text-title-sm">
            History
          </h3>
          <History items={entry.history} />
        </section>
      </CardContent>
      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
        tone="destructive"
        title={
          pending?.kind === "link"
            ? `Retire the link to ${pending.name}?`
            : `Retire ${pending?.kind === "entry" ? pending.entry.name : ""}?`
        }
        description={
          pending?.kind === "link"
            ? "The link stops being part of the approved catalogue. It stays in the history and cannot be restored; you can add a new link later."
            : `The ${label} and its links stop being part of the approved catalogue. They stay in the history and cannot be restored; its name and aliases become available for a new entry.`
        }
        confirmLabel={pending?.kind === "link" ? "Retire link" : `Retire ${label}`}
        onConfirm={() => {
          if (pending?.kind === "link") {
            const { link, name } = pending;
            void run(
              () => catalogueApi.actOnLink(link.id, "retire", link.revision).then(refresh),
              () => `Link to ${name} retired.`,
            );
          } else if (pending?.kind === "entry") {
            const target = pending.entry;
            void run(
              () => catalogueApi.act(kind, target.id, "retire", target.revision).then(onChanged),
              () => `${target.name} retired.`,
            );
          }
        }}
      />
    </Card>
  );
}

export function MasterData() {
  const [kind, setKind] = useState<CatalogueKind>("occupations");
  const [status, setStatus] = useState<CatalogueStatus | "">("");
  const [list, setList] = useState<EntryList | null>(null);
  const [denied, setDenied] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<CatalogueEntryDetail | null>(null);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    catalogueApi.list(kind, status).then(
      (body) => {
        setList(body);
        setLoadError(null);
      },
      (error: unknown) => {
        if (isPermissionDenied(error)) setDenied(true);
        else setLoadError(errorText(error));
      },
    );
  }, [kind, status]);
  useEffect(load, [load]);

  /** Runs a write, shows the outcome, and reloads the list. */
  const run = useCallback(
    async <T,>(work: () => Promise<T>, success: (result: T) => string): Promise<boolean> => {
      setBusy(true);
      setFeedback(null);
      try {
        const result = await work();
        setFeedback({ tone: "success", text: success(result) });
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

  const open = (entry: CatalogueEntry) => {
    setFeedback(null);
    catalogueApi.get(kind, entry.id).then(setSelected, (error: unknown) => {
      setFeedback({ tone: "error", text: errorText(error) });
    });
  };

  if (denied)
    return (
      <Alert tone="info" title="Catalogue management permission required">
        Managing occupations and skills needs the catalogue-management permission, which platform
        operators grant to designated administrators.
      </Alert>
    );
  if (loadError)
    return (
      <Alert tone="error" title="The catalogue could not be loaded">
        {loadError}
      </Alert>
    );

  const labels = KIND_LABEL[kind];
  return (
    <div className="flex flex-col gap-6">
      <Alert tone="info" title="Catalogue only">
        Approved entries are not yet used by career recommendations or the job form. Candidate
        profiles keep the titles and skills candidates entered.
      </Alert>
      <div className="flex flex-wrap items-end gap-4">
        <div role="group" aria-label="Catalogue" className="flex gap-2">
          {(["occupations", "skills"] as const).map((k) => (
            <Button
              key={k}
              variant={k === kind ? "primary" : "outline"}
              aria-pressed={k === kind}
              onClick={() => {
                setKind(k);
                setSelected(null);
                setList(null);
                setFeedback(null);
              }}
            >
              {KIND_LABEL[k].many}
            </Button>
          ))}
        </div>
        <Field id="catalogue-status" label="Status" className="w-48">
          <Select
            id="catalogue-status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value as CatalogueStatus | "");
            }}
          >
            <option value="">All</option>
            <option value="draft">Draft</option>
            <option value="approved">Approved</option>
            <option value="retired">Retired</option>
          </Select>
        </Field>
      </div>

      {feedback && (
        <Alert tone={feedback.tone} live={feedback.tone === "error" ? "alert" : "status"}>
          {feedback.text}
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle as="h2">New {labels.one}</CardTitle>
        </CardHeader>
        <CardContent>
          <EntryForm
            key={kind}
            kind={kind}
            idPrefix="new"
            initial={{ name: "", aliases: [], description: "" }}
            submitLabel={`Create draft ${labels.one}`}
            busy={busy}
            onSubmit={(input) =>
              run(
                () =>
                  catalogueApi
                    .create(kind, input)
                    .then((created) => catalogueApi.get(kind, created.id))
                    .then((detail) => {
                      setSelected(detail);
                      return detail;
                    }),
                (detail) => `${detail.name} created as a draft.`,
              )
            }
          />
        </CardContent>
      </Card>

      {list === null ? (
        <LoadingState label={`Loading ${labels.many.toLowerCase()}`} />
      ) : list.items.length === 0 ? (
        <EmptyState
          title={`No ${labels.many.toLowerCase()}`}
          description={status ? "Nothing matches this status." : `Create the first ${labels.one}.`}
        />
      ) : (
        <Table caption={labels.many}>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Name</TableHeaderCell>
              <TableHeaderCell>Aliases</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell>Updated</TableHeaderCell>
              <TableHeaderCell>Action</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {list.items.map((entry) => (
              <TableRow key={entry.id}>
                <TableCell className="font-medium">{entry.name}</TableCell>
                <TableCell>{entry.aliases.join(", ") || "—"}</TableCell>
                <TableCell>
                  <StatusBadge status={entry.status} />
                </TableCell>
                <TableCell>{formatDate(entry.updated_at)}</TableCell>
                <TableCell>
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={`Open ${entry.name}`}
                    onClick={() => {
                      open(entry);
                    }}
                  >
                    Open
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {list?.truncated && (
        <p className="text-muted-foreground">Showing the 500 most recently updated entries.</p>
      )}

      {selected && (
        <EntryDetail
          key={selected.id}
          kind={kind}
          entry={selected}
          busy={busy}
          run={run}
          onChanged={setSelected}
        />
      )}
    </div>
  );
}
