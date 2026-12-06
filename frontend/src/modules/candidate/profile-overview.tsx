import { Icon, type IconName } from "@/components/icons/icons";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { Profile, ProfileOptions } from "./api";
import { CAREER_STAGES, JOB_SEARCH, labelOf } from "./profile-forms";
import { BAND_LABELS, strengthBand, strengthLabel } from "./strength";
import { StrengthRing } from "./strength-ring";

/**
 * Career Profile overview (Figma profile header, section tabs and completeness
 * card). Everything shown comes from the saved profile. There are no invented
 * statistics, views or scores (D-028): the strength value is completeness only.
 */

export const PROFILE_SECTIONS: readonly { id: string; label: string; icon: IconName }[] = [
  { id: "profile-personal", label: "Personal", icon: "user" },
  { id: "profile-experience", label: "Experience", icon: "briefcase" },
  { id: "profile-education", label: "Education", icon: "graduation-cap" },
  { id: "profile-skills", label: "Skills", icon: "star" },
  { id: "profile-languages", label: "Languages", icon: "globe" },
  { id: "profile-certifications", label: "Certifications", icon: "award" },
  { id: "profile-preferences", label: "Preferences", icon: "target" },
  { id: "profile-direction", label: "Career direction", icon: "compass" },
  { id: "profile-cvs", label: "CVs", icon: "file-text" },
];

/** Where each strength item is edited on this page. */
const ITEM_SECTION: Record<string, string> = {
  full_name: "profile-personal",
  location: "profile-personal",
  career_stage: "profile-personal",
  headline: "profile-personal",
  summary: "profile-personal",
  experience: "profile-experience",
  education: "profile-education",
  skills: "profile-skills",
  skills_five: "profile-skills",
  languages: "profile-languages",
  preferences: "profile-preferences",
  target_role: "profile-direction",
  career_direction: "profile-direction",
  cv: "profile-cvs",
};

export function ProfileHeader({
  profile,
  options,
}: {
  readonly profile: Profile;
  readonly options: ProfileOptions;
}) {
  const country = options.countries.find((c) => c.code === profile.country)?.name ?? "";
  const location = [profile.city, country].filter(Boolean).join(", ");
  const stage = profile.career_stage ? labelOf(CAREER_STAGES, profile.career_stage) : "";
  const status = profile.job_search_status ? labelOf(JOB_SEARCH, profile.job_search_status) : "";
  const current = profile.experience.find((role) => role.is_current);
  return (
    <Card>
      <CardContent className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-start gap-4">
          <Avatar name={profile.full_name || undefined} size="lg" decorative />
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-h4 text-foreground break-words">
              {profile.full_name || "Your name"}
            </p>
            <p className="text-body-md text-muted-foreground">
              {profile.headline || "Add a professional headline"}
            </p>
            {(location || stage || current) && (
              <p className="text-body-sm text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1">
                {location && (
                  <span className="inline-flex items-center gap-1">
                    <Icon name="map-pin" className="size-4" />
                    {location}
                  </span>
                )}
                {stage && <span>{stage}</span>}
                {current && <span>Currently at {current.company}</span>}
              </p>
            )}
            <div className="mt-1 flex flex-wrap gap-2">
              {status && <Badge tone="success">{status}</Badge>}
              <Badge tone="neutral">
                <Icon name="lock" className="size-3" />
                Private to you
              </Badge>
            </div>
          </div>
        </div>
        <div className="border-border flex items-center gap-4 border-t pt-4 sm:border-t-0 sm:border-s sm:ps-5 sm:pt-0">
          <StrengthRing score={profile.strength.score} size="sm" />
          <div className="flex flex-col gap-2">
            <p className="text-label-md text-foreground">
              Profile strength
              <span className="text-muted-foreground font-normal">
                {" "}
                · {BAND_LABELS[strengthBand(profile.strength.score)]}
              </span>
            </p>
            <ButtonLink href="/career/onboarding" variant="outline" size="sm" leadingIcon="compass">
              Open guided setup
            </ButtonLink>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/** In-page links to each section (Figma tabs; one page, so every section stays saved in place). */
export function ProfileSectionNav() {
  return (
    <nav aria-label="Profile sections" className="-mx-1 overflow-x-auto px-1">
      <ul className="border-border bg-card flex w-max min-w-full gap-1 rounded-(--card-radius) border p-1">
        {PROFILE_SECTIONS.map((section) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              className="text-label-md text-muted-foreground hover:bg-muted hover:text-foreground flex items-center gap-1.5 rounded-md px-3 py-1.5 whitespace-nowrap transition-colors duration-(--duration-fast)"
            >
              <Icon name={section.icon} className="size-4" />
              {section.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Completeness checklist: every strength item with its saved state and where to fix it. */
export function ProfileChecklist({ profile }: { readonly profile: Profile }) {
  const items = [
    ...profile.strength.required.map((item) => ({ ...item, required: true })),
    ...profile.strength.recommended.map((item) => ({ ...item, required: false })),
  ];
  const remaining = items.filter((item) => item.required && !item.met).length;
  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 className="text-h5 text-foreground">Profile completeness</h2>
          <p className="text-body-sm text-muted-foreground">
            {remaining === 0
              ? "Every required detail is in place."
              : `${String(remaining)} required ${remaining === 1 ? "detail is" : "details are"} missing.`}{" "}
            This measures completeness only, not hiring outcomes.
          </p>
        </div>
        <ul aria-label="Profile checklist" className="text-body-sm flex flex-col gap-2.5">
          {items.map((item) => (
            <li key={item.key} className="flex items-start gap-2">
              <span
                aria-hidden="true"
                className={
                  item.met
                    ? "border-success-border bg-success-surface text-success-surface-foreground mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border"
                    : "border-border mt-0.5 size-4 shrink-0 rounded-full border-2"
                }
              >
                {item.met && <Icon name="check" className="size-2.5" />}
              </span>
              <span className="flex min-w-0 flex-col">
                {item.met ? (
                  <span className="text-foreground">
                    {strengthLabel(item.key)}
                    <span className="sr-only"> (done)</span>
                  </span>
                ) : (
                  <a
                    href={`#${ITEM_SECTION[item.key] ?? "profile-personal"}`}
                    className="text-link font-medium underline-offset-4 hover:underline"
                  >
                    {strengthLabel(item.key)}
                  </a>
                )}
                {!item.met && (
                  <span className="text-muted-foreground text-body-xs">
                    {item.required ? "Required" : "Recommended"}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
