"use client";

/**
 * Career Profile: the editable Digital Twin (docs/package-3/CV_VERSIONS.md). The
 * candidate-confirmed profile is the source of truth; uploaded CVs and their
 * extraction drafts are shown separately, and generated CVs are listed as versions.
 * Everything here is private to the candidate.
 */
import { useCallback, useEffect, useState, type SubmitEvent } from "react";
import { Alert } from "@/components/ui/alert";
import { Icon, type IconName } from "@/components/icons/icons";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LoadingState } from "@/components/ui/loading";
import { candidateApi, type Profile, type ProfileOptions, type SectionName } from "./api";
import { CvUploader, DraftReview } from "./cv-steps";
import { CvVersionsPanel } from "./cv-versions";
import { documentsApi, pipelineView, type CvDocument } from "./documents-api";
import { fieldErrors, messageFor, staleProfile } from "./errors";
import {
  changedValues,
  ProfileGroupFields,
  readGroup,
  type FieldErrors,
  type ProfileGroup,
} from "./profile-forms";
import { SectionEditor } from "./section-editor";
import { ProfileChecklist, ProfileHeader, ProfileSectionNav } from "./profile-overview";

const GROUPS: Record<ProfileGroup, { title: string; icon: IconName }> = {
  personal: { title: "Personal details", icon: "user" },
  preferences: { title: "Job preferences", icon: "target" },
  direction: { title: "Career direction", icon: "compass" },
};
const SECTIONS: readonly SectionName[] = [
  "experience",
  "education",
  "skills",
  "languages",
  "certifications",
];
const DOCUMENT_STATES: Record<ReturnType<typeof pipelineView>, string> = {
  scanning: "Security scan in progress",
  blocked: "Did not pass the security check",
  extracting: "Being read",
  failed: "Could not be read",
  unavailable: "Reading unavailable",
  review_ready: "Ready for you to check",
  confirmed: "Details confirmed",
  rejected: "Details discarded",
};

function SectionCard({
  id,
  title,
  icon,
  children,
}: {
  id: string;
  title: string;
  icon: IconName;
  children: React.ReactNode;
}) {
  return (
    <Card id={id} className="scroll-mt-24">
      <CardContent className="flex flex-col gap-4">
        <h2 id={`${id}-title`} className="text-h5 text-foreground flex items-center gap-2">
          <Icon name={icon} className="text-muted-foreground size-5" />
          {title}
        </h2>
        {children}
      </CardContent>
    </Card>
  );
}

function GroupForm({
  group,
  profile,
  options,
  onSaved,
}: {
  group: ProfileGroup;
  profile: Profile;
  options: ProfileOptions;
  onSaved: (profile: Profile) => void;
}) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function save(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = changedValues(profile, readGroup(group, new FormData(event.currentTarget)));
    setErrors({});
    setError(null);
    setNotice(null);
    if (Object.keys(values).length === 0) {
      setNotice("No changes to save.");
      return;
    }
    setPending(true);
    try {
      onSaved(await candidateApi.updateProfile(profile.revision, values));
      setNotice("Saved.");
    } catch (caught) {
      const stale = staleProfile(caught);
      if (stale) onSaved(stale);
      setErrors(fieldErrors(caught));
      setError(messageFor(caught));
    } finally {
      setPending(false);
    }
  }

  return (
    // The key resets the uncontrolled fields when another device changed the profile.
    <form
      key={profile.revision}
      onSubmit={(event) => void save(event)}
      noValidate
      className="flex flex-col gap-4"
    >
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
      <ProfileGroupFields group={group} profile={profile} options={options} errors={errors} />
      <Button type="submit" variant="primary" className="self-start" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}

function UploadedCvs({
  documents,
  onChanged,
}: {
  documents: readonly CvDocument[];
  onChanged: () => Promise<void>;
}) {
  const [reviewing, setReviewing] = useState<string | null>(null);
  const [uploaderKey, setUploaderKey] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function download(id: string) {
    setError(null);
    try {
      const { url } = await documentsApi.downloadUrl(id);
      window.location.assign(url);
    } catch (caught) {
      setError(messageFor(caught));
    }
  }

  if (reviewing) {
    return (
      <div className="flex flex-col gap-4">
        <DraftReview
          documentId={reviewing}
          onDone={() => {
            setReviewing(null);
            void onChanged();
          }}
        />
        <Button
          type="button"
          variant="ghost"
          className="self-start"
          onClick={() => {
            setReviewing(null);
          }}
        >
          Back to my CVs
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-body-md text-muted-foreground">
        Your original files are kept as uploaded and never changed. Details read from a CV reach
        your profile only after you check and confirm them.
      </p>
      {error && (
        <Alert tone="error" live="alert">
          {error}
        </Alert>
      )}
      {documents.length > 0 && (
        <ul aria-label="Uploaded CVs" className="divide-border flex flex-col divide-y">
          {documents.map((document) => {
            const view = pipelineView(document);
            return (
              <li
                key={document.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                <div className="flex flex-col">
                  <span className="text-label-md text-foreground">{document.original_name}</span>
                  <span className="text-body-sm text-muted-foreground">
                    {DOCUMENT_STATES[view]}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {view === "review_ready" && (
                    <Button
                      type="button"
                      variant="primary"
                      onClick={() => {
                        setReviewing(document.id);
                      }}
                    >
                      Check the details
                    </Button>
                  )}
                  {document.scan_state === "clean" && (
                    <Button
                      type="button"
                      variant="outline"
                      aria-label={`Download ${document.original_name}`}
                      onClick={() => void download(document.id)}
                    >
                      Download
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <CvUploader
        key={uploaderKey}
        initial={null}
        onReview={(document) => {
          setReviewing(document.id);
          setUploaderKey((key) => key + 1);
          void onChanged();
        }}
      />
    </div>
  );
}

interface Loaded {
  profile: Profile;
  options: ProfileOptions;
  documents: CvDocument[];
}

export function CareerProfile() {
  const [data, setData] = useState<Loaded | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([candidateApi.profile(), candidateApi.options(), documentsApi.list()])
      .then(([profile, options, list]) => {
        if (active) setData({ profile, options, documents: list.documents });
      })
      .catch((caught: unknown) => {
        if (active) setLoadError(messageFor(caught));
      });
    return () => {
      active = false;
    };
  }, []);

  const reload = useCallback(async () => {
    const [profile, list] = await Promise.all([candidateApi.profile(), documentsApi.list()]);
    setData((current) => (current ? { ...current, profile, documents: list.documents } : current));
  }, []);

  if (loadError)
    return (
      <Alert tone="error" title="Your profile could not be loaded">
        {loadError}
      </Alert>
    );
  if (!data) return <LoadingState label="Loading your profile" rows={3} />;

  const { profile, options, documents } = data;
  const setProfile = (fresh: Profile) => {
    setData((current) => (current ? { ...current, profile: fresh } : current));
  };

  const group = (name: ProfileGroup) => (
    <SectionCard id={`profile-${name}`} title={GROUPS[name].title} icon={GROUPS[name].icon}>
      <GroupForm group={name} profile={profile} options={options} onSaved={setProfile} />
    </SectionCard>
  );

  return (
    <div className="flex flex-col gap-5">
      <ProfileHeader profile={profile} options={options} />
      <ProfileSectionNav />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="flex min-w-0 flex-col gap-5">
          {group("personal")}
          {SECTIONS.map((section) => (
            <Card key={section}>
              <CardContent>
                <SectionEditor
                  section={section}
                  entries={profile[section] as never}
                  onChanged={reload}
                  showHeading
                />
              </CardContent>
            </Card>
          ))}
          {group("preferences")}
          {group("direction")}
          <SectionCard id="profile-cvs" title="CVs" icon="file-text">
            <section aria-labelledby="profile-uploaded" className="flex flex-col gap-3">
              <h3 id="profile-uploaded" className="text-label-lg text-foreground">
                Uploaded CVs
              </h3>
              <UploadedCvs documents={documents} onChanged={reload} />
            </section>
            <section
              aria-labelledby="profile-generated"
              className="border-border flex flex-col gap-3 border-t pt-5"
            >
              <h3 id="profile-generated" className="text-label-lg text-foreground">
                Generated CVs
              </h3>
              <CvVersionsPanel profileRevision={profile.revision} onGenerated={reload} />
            </section>
          </SectionCard>
        </div>
        <aside
          aria-label="Profile completeness"
          className="flex flex-col gap-5 lg:sticky lg:top-24"
        >
          <ProfileChecklist profile={profile} />
        </aside>
      </div>
    </div>
  );
}
