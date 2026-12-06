"use client";

/**
 * Generated CV versions (docs/package-3/CV_VERSIONS.md): an HTML preview of the
 * confirmed facts, generation as PDF or Word, and the list of earlier versions,
 * which never change. Used on the Career Profile page and the onboarding review step.
 */
import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/loading";
import { ApiError } from "@/lib/api/client";
import {
  versionsApi,
  type CvFormat,
  type CvPreview as Preview,
  type CvSnapshot,
  type CvVersion,
} from "./documents-api";
import { messageFor } from "./errors";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const SKILL_LEVELS: Record<string, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  expert: "Expert",
};
const LANGUAGE_LEVELS: Record<string, string> = {
  elementary: "Elementary",
  limited_working: "Limited working",
  professional_working: "Professional working",
  full_professional: "Full professional",
  native: "Native or bilingual",
};
const MISSING_LABELS: Record<string, string> = {
  full_name: "your full name",
  experience_education_or_skills: "at least one experience, education or skill entry",
};

export function monthText(value: string | null): string {
  if (!value) return "";
  const [year, month] = value.split("-");
  return `${MONTHS[Number(month) - 1] ?? ""} ${year ?? ""}`.trim();
}

/** Same wording as the generated document (template basic-v1). */
export function period(start: string | null, end: string | null, current = false): string {
  const from = monthText(start);
  const to = current ? "Present" : monthText(end);
  return from && to ? `${from} – ${to}` : from || to;
}

function withLevel(name: string, level: string, labels: Record<string, string>): string {
  const label = labels[level];
  return label ? `${name} (${label})` : name;
}

function Paragraphs({ text }: { text: string }) {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  return (
    <>
      {lines.map((line, index) => (
        <p key={index} className="text-body-sm text-foreground">
          {line}
        </p>
      ))}
    </>
  );
}

function PreviewHeading({ children }: { children: string }) {
  return (
    <h4 className="text-label-lg text-foreground border-border mt-3 border-b pb-1">{children}</h4>
  );
}

/** An HTML rendering of a snapshot: only the confirmed facts, like the document. */
export function CvSnapshotView({ snapshot }: { snapshot: CvSnapshot }) {
  const place = [snapshot.city, snapshot.country_name].filter(Boolean).join(", ");
  return (
    <article
      aria-label="CV preview"
      className="border-border bg-card flex flex-col gap-1 rounded-lg border p-5"
    >
      <p className="text-h4 text-foreground">{snapshot.full_name}</p>
      {snapshot.headline && (
        <p className="text-body-md text-muted-foreground">{snapshot.headline}</p>
      )}
      {place && <p className="text-body-sm text-muted-foreground">{place}</p>}
      {snapshot.summary && (
        <>
          <PreviewHeading>Profile</PreviewHeading>
          <Paragraphs text={snapshot.summary} />
        </>
      )}
      {snapshot.experience.length > 0 && <PreviewHeading>Experience</PreviewHeading>}
      {snapshot.experience.map((item, index) => (
        <div key={index} className="mt-1">
          <p className="text-label-md text-foreground">
            {item.title} · {item.company}
          </p>
          <p className="text-body-sm text-muted-foreground">
            {[period(item.start_month, item.end_month, item.is_current), item.location]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <Paragraphs text={item.description} />
        </div>
      ))}
      {snapshot.education.length > 0 && <PreviewHeading>Education</PreviewHeading>}
      {snapshot.education.map((item, index) => {
        const detail = [item.qualification, item.field_of_study].filter(Boolean).join(", ");
        return (
          <div key={index} className="mt-1">
            <p className="text-label-md text-foreground">
              {detail ? `${detail} · ${item.institution}` : item.institution}
            </p>
            <p className="text-body-sm text-muted-foreground">
              {period(item.start_month, item.end_month)}
            </p>
            <Paragraphs text={item.description} />
          </div>
        );
      })}
      {snapshot.skills.length > 0 && (
        <>
          <PreviewHeading>Skills</PreviewHeading>
          <p className="text-body-sm text-foreground">
            {snapshot.skills.map((s) => withLevel(s.name, s.proficiency, SKILL_LEVELS)).join(", ")}
          </p>
        </>
      )}
      {snapshot.languages.length > 0 && (
        <>
          <PreviewHeading>Languages</PreviewHeading>
          <p className="text-body-sm text-foreground">
            {snapshot.languages
              .map((l) => withLevel(l.name, l.proficiency, LANGUAGE_LEVELS))
              .join(", ")}
          </p>
        </>
      )}
      {snapshot.certifications.length > 0 && <PreviewHeading>Certifications</PreviewHeading>}
      {snapshot.certifications.map((item, index) => (
        <div key={index} className="mt-1">
          <p className="text-label-md text-foreground">
            {item.issuer ? `${item.name} · ${item.issuer}` : item.name}
          </p>
          <p className="text-body-sm text-muted-foreground">
            {[
              item.issued_month && `Issued ${monthText(item.issued_month)}`,
              item.expires_month && `Expires ${monthText(item.expires_month)}`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      ))}
    </article>
  );
}

function sizeText(bytes: number): string {
  return bytes < 1024 * 1024
    ? `${String(Math.max(1, Math.round(bytes / 1024)))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function dateText(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export async function downloadVersion(id: string): Promise<void> {
  const { url } = await versionsApi.downloadUrl(id);
  window.location.assign(url);
}

/**
 * Preview, generate and list CV versions. `profileRevision` reloads the preview when
 * the confirmed profile changes.
 */
export function CvVersionsPanel({
  profileRevision,
  onGenerated,
}: {
  profileRevision: number;
  onGenerated?: () => Promise<void> | void;
}) {
  const [preview, setPreview] = useState<Preview | null>(null);
  const [versions, setVersions] = useState<CvVersion[] | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState<CvFormat | null>(null);
  const [pdfRefused, setPdfRefused] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([versionsApi.preview(), versionsApi.list()])
      .then(([freshPreview, list]) => {
        if (!active) return;
        setPreview(freshPreview);
        setVersions(list.versions);
      })
      .catch((caught: unknown) => {
        if (active) setError(messageFor(caught));
      });
    return () => {
      active = false;
    };
  }, [profileRevision]);

  async function generate(format: CvFormat) {
    if (!preview) return;
    setPending(format);
    setError(null);
    setNotice(null);
    try {
      // The revision of the preview shown: a newer profile is refused, not used unseen.
      const version = await versionsApi.generate(format, preview.profile_revision);
      const list = await versionsApi.list();
      setVersions(list.versions);
      setNotice(
        `Version ${String(version.number)} (${format.toUpperCase()}) is ready to download.`,
      );
      await onGenerated?.();
    } catch (caught) {
      if (caught instanceof ApiError && caught.code === "unsupported_characters") {
        setPdfRefused(profileRevision);
      }
      if (caught instanceof ApiError && caught.code === "stale_revision") {
        // Another device changed the profile: show the newer preview to check first.
        const fresh = (caught.payload as { preview?: Preview } | null)?.preview;
        if (fresh) {
          setPreview(fresh);
          setShowPreview(true);
        }
      }
      setError(messageFor(caught));
    } finally {
      setPending(null);
    }
  }

  async function download(id: string) {
    setError(null);
    try {
      await downloadVersion(id);
    } catch (caught) {
      setError(messageFor(caught));
    }
  }

  if (!preview || !versions) {
    return error ? (
      <Alert tone="error" title="Your CVs could not be loaded">
        {error}
      </Alert>
    ) : (
      <Spinner label="Loading your CVs" />
    );
  }

  const pdfBlocked = pdfRefused === profileRevision;
  // After a profile save the preview reloads; generating before it arrives would send the
  // older revision and be refused, so wait for the preview of the saved profile.
  const previewLoading = preview.profile_revision < profileRevision;
  return (
    <div className="flex flex-col gap-4">
      <p className="text-body-md text-muted-foreground">
        A basic CV built only from the details you confirmed. Phone and email are not included.
        Earlier versions are kept unchanged.
      </p>
      {error && (
        <Alert tone="error" live="alert">
          {error}
        </Alert>
      )}
      {notice && (
        <Alert tone="success" live="status">
          {notice}
        </Alert>
      )}
      {preview.ready ? (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="primary"
            disabled={pending !== null || pdfBlocked || previewLoading}
            onClick={() => void generate("pdf")}
          >
            {pending === "pdf" ? "Generating…" : "Generate PDF"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={pending !== null || previewLoading}
            onClick={() => void generate("docx")}
          >
            {pending === "docx" ? "Generating…" : "Generate Word document"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            aria-expanded={showPreview}
            onClick={() => {
              setShowPreview((shown) => !shown);
            }}
          >
            {showPreview ? "Hide preview" : "Preview"}
          </Button>
        </div>
      ) : (
        <Alert tone="info" title="Not enough details yet">
          To generate a CV, add{" "}
          {preview.missing.map((key) => MISSING_LABELS[key] ?? key).join(" and ")}.
        </Alert>
      )}
      {showPreview && preview.ready && <CvSnapshotView snapshot={preview.snapshot} />}
      {versions.length > 0 ? (
        <ul aria-label="Generated CVs" className="divide-border flex flex-col divide-y">
          {versions.map((version) => (
            <li key={version.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <div className="flex flex-col">
                <span className="text-label-md text-foreground">
                  Version {String(version.number)}{" "}
                  <Badge tone="neutral">{version.format.toUpperCase()}</Badge>
                </span>
                <span className="text-body-sm text-muted-foreground">
                  {dateText(version.created_at)} · {sizeText(version.size)}
                  {version.profile_revision === preview.profile_revision
                    ? " · Up to date"
                    : " · From an earlier profile"}
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => void download(version.id)}
                aria-label={`Download version ${String(version.number)} (${version.format.toUpperCase()})`}
              >
                Download
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body-sm text-muted-foreground">You have not generated a CV yet.</p>
      )}
    </div>
  );
}
