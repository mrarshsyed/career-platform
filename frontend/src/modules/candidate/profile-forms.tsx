"use client";

/**
 * Field groups for the profile's scalar facts. Shared by onboarding and the Career
 * Profile page. Uncontrolled inputs: the parent form reads them with `readGroup`,
 * and is re-keyed on the profile revision so a reload shows the saved values.
 */
import type { ReactNode } from "react";
import type { IconName } from "@/components/icons/icons";
import { Checkbox, ChoiceGroup, Radio } from "@/components/ui/choice";
import { describedBy, Field, Input, Select, Textarea } from "@/components/ui/field";
import type { Profile, ProfileFields, ProfileOptions } from "./api";
import { OptionCard } from "./option-card";

export type FieldErrors = Record<string, string[]>;
export type ProfileGroup = "personal" | "preferences" | "direction";

export const CAREER_STAGES = [
  ["graduate", "Graduate or early career"],
  ["experienced", "Experienced professional"],
  ["career_changer", "Changing career"],
  ["returner", "Returning to work"],
] as const;

export const JOB_SEARCH = [
  ["actively_looking", "Actively looking"],
  ["open_to_opportunities", "Open to opportunities"],
  ["not_looking", "Not looking right now"],
] as const;

const ARRANGEMENTS = [
  ["onsite", "On-site"],
  ["hybrid", "Hybrid"],
  ["remote", "Remote"],
] as const;

const EMPLOYMENT = [
  ["full_time", "Full time"],
  ["part_time", "Part time"],
  ["contract", "Contract"],
  ["internship", "Internship"],
] as const;

const NOTICE = [
  ["immediate", "Immediately"],
  ["one_week", "One week"],
  ["two_weeks", "Two weeks"],
  ["one_month", "One month"],
  ["two_months", "Two months"],
  ["three_months_or_more", "Three months or more"],
] as const;

export const DIRECTIONS = [
  ["grow_current", "Grow in my current field"],
  ["move_senior", "Move into a more senior role"],
  ["change_direction", "Change direction"],
  ["leadership", "Move into leadership"],
  ["unsure", "Not sure yet"],
] as const;

export function labelOf(table: readonly (readonly [string, string])[], value: string): string {
  return table.find(([key]) => key === value)?.[1] ?? value;
}

function str(data: FormData, name: string): string {
  const raw = data.get(name);
  return typeof raw === "string" ? raw.trim() : "";
}

function list(data: FormData, name: string): string[] {
  return str(data, name)
    .split(/[,\n]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function all(data: FormData, name: string): string[] {
  return data.getAll(name).filter((v): v is string => typeof v === "string");
}

/** The values of one group, ready for `PATCH /me/profile`. */
export function readGroup(group: ProfileGroup, data: FormData): Partial<ProfileFields> {
  if (group === "personal") {
    return {
      full_name: str(data, "full_name"),
      headline: str(data, "headline"),
      city: str(data, "city"),
      country: str(data, "country"),
      phone: str(data, "phone"),
      career_stage: str(data, "career_stage") as ProfileFields["career_stage"],
      summary: str(data, "summary"),
    };
  }
  if (group === "preferences") {
    const salary = str(data, "salary_min");
    const relocate = str(data, "willing_to_relocate");
    return {
      job_search_status: str(data, "job_search_status"),
      desired_roles: list(data, "desired_roles"),
      preferred_locations: list(data, "preferred_locations"),
      work_arrangements: all(data, "work_arrangements"),
      employment_types: all(data, "employment_types"),
      salary_min: salary || null,
      salary_currency: str(data, "salary_currency"),
      salary_period: str(data, "salary_period"),
      notice_period: str(data, "notice_period"),
      willing_to_relocate: relocate === "" ? null : relocate === "yes",
    };
  }
  return { career_direction: str(data, "career_direction"), target_role: str(data, "target_role") };
}

/** Only the values that differ from the saved profile. */
export function changedValues(
  profile: Profile,
  values: Partial<ProfileFields>,
): Partial<ProfileFields> {
  const changed: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(values)) {
    const current = profile[key as keyof ProfileFields];
    if (JSON.stringify(current ?? null) !== JSON.stringify(value ?? null)) changed[key] = value;
  }
  return changed;
}

function TextInput({
  name,
  label,
  profile,
  errors,
  description,
  required,
  maxLength,
  autoComplete,
  value,
  inputMode,
}: {
  name: string;
  label: string;
  profile: Profile;
  errors: FieldErrors;
  description?: ReactNode;
  required?: boolean;
  maxLength: number;
  autoComplete?: string;
  value?: string;
  inputMode?: "text" | "tel" | "decimal";
}) {
  const id = `profile-${name}`;
  const error = errors[name]?.join(" ");
  const initial = value ?? String(profile[name as keyof ProfileFields] ?? "");
  return (
    <Field id={id} label={label} description={description} error={error} required={required}>
      <Input
        id={id}
        name={name}
        defaultValue={initial}
        maxLength={maxLength}
        required={required}
        autoComplete={autoComplete}
        inputMode={inputMode}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, { description, error })}
      />
    </Field>
  );
}

function SelectInput({
  name,
  label,
  profile,
  errors,
  options,
  required,
  placeholder = "Select…",
}: {
  name: string;
  label: string;
  profile: Profile;
  errors: FieldErrors;
  options: readonly (readonly [string, string])[];
  required?: boolean;
  placeholder?: string;
}) {
  const id = `profile-${name}`;
  const error = errors[name]?.join(" ");
  return (
    <Field id={id} label={label} error={error} required={required}>
      <Select
        id={id}
        name={name}
        defaultValue={String(profile[name as keyof ProfileFields] ?? "")}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, { error })}
      >
        <option value="">{placeholder}</option>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </Select>
    </Field>
  );
}

function GroupError({ errors, name }: { errors: FieldErrors; name: string }) {
  const error = errors[name]?.join(" ");
  return error ? <p className="text-body-sm text-error">{error}</p> : null;
}

export function PersonalFields({
  profile,
  options,
  errors,
}: {
  profile: Profile;
  options: ProfileOptions;
  errors: FieldErrors;
}) {
  const countries = options.countries.map((c) => [c.code, c.name] as const);
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <TextInput
        name="full_name"
        label="Full name"
        profile={profile}
        errors={errors}
        required
        maxLength={150}
        autoComplete="name"
      />
      <TextInput
        name="headline"
        label="Professional headline"
        description="For example: Data analyst with three years in retail."
        profile={profile}
        errors={errors}
        maxLength={160}
      />
      <TextInput
        name="city"
        label="City"
        profile={profile}
        errors={errors}
        required
        maxLength={100}
        autoComplete="address-level2"
      />
      <SelectInput
        name="country"
        label="Country"
        profile={profile}
        errors={errors}
        options={countries}
        required
      />
      <TextInput
        name="phone"
        label="Phone (optional)"
        description="Kept private. Never shown on generated CVs."
        profile={profile}
        errors={errors}
        maxLength={32}
        autoComplete="tel"
        inputMode="tel"
      />
      <SelectInput
        name="career_stage"
        label="Career stage"
        profile={profile}
        errors={errors}
        options={CAREER_STAGES}
        required
      />
      <div className="sm:col-span-2">
        <Field
          id="profile-summary"
          label="Professional summary (optional)"
          error={errors.summary?.join(" ")}
        >
          <Textarea
            id="profile-summary"
            name="summary"
            rows={5}
            maxLength={2000}
            defaultValue={profile.summary}
            aria-invalid={errors.summary ? true : undefined}
            aria-describedby={describedBy("profile-summary", {
              error: errors.summary?.join(" "),
            })}
          />
        </Field>
      </div>
    </div>
  );
}

export function PreferenceFields({
  profile,
  options,
  errors,
}: {
  profile: Profile;
  options: ProfileOptions;
  errors: FieldErrors;
}) {
  const currencies = options.currencies.map((c) => [c.code, `${c.code} · ${c.name}`] as const);
  const relocate =
    profile.willing_to_relocate === null ? "" : profile.willing_to_relocate ? "yes" : "no";
  return (
    <div className="grid gap-6">
      <SelectInput
        name="job_search_status"
        label="Job search status"
        profile={profile}
        errors={errors}
        options={JOB_SEARCH}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextInput
          name="desired_roles"
          label="Desired roles"
          description="Separate roles with commas. Up to 10."
          profile={profile}
          errors={errors}
          maxLength={1100}
          value={profile.desired_roles.join(", ")}
        />
        <TextInput
          name="preferred_locations"
          label="Preferred locations"
          description="Separate locations with commas. Up to 10."
          profile={profile}
          errors={errors}
          maxLength={1100}
          value={profile.preferred_locations.join(", ")}
        />
      </div>
      <ChoiceGroup legend="Work arrangements" orientation="horizontal">
        {ARRANGEMENTS.map(([value, text]) => (
          <Checkbox
            key={value}
            name="work_arrangements"
            value={value}
            label={text}
            defaultChecked={profile.work_arrangements.includes(value)}
          />
        ))}
      </ChoiceGroup>
      <GroupError errors={errors} name="work_arrangements" />
      <ChoiceGroup legend="Employment types" orientation="horizontal">
        {EMPLOYMENT.map(([value, text]) => (
          <Checkbox
            key={value}
            name="employment_types"
            value={value}
            label={text}
            defaultChecked={profile.employment_types.includes(value)}
          />
        ))}
      </ChoiceGroup>
      <GroupError errors={errors} name="employment_types" />
      <div className="grid gap-5 sm:grid-cols-3">
        <TextInput
          name="salary_min"
          label="Minimum salary (optional)"
          profile={profile}
          errors={errors}
          maxLength={15}
          inputMode="decimal"
          value={profile.salary_min ?? ""}
        />
        <SelectInput
          name="salary_currency"
          label="Currency"
          profile={profile}
          errors={errors}
          options={currencies}
        />
        <SelectInput
          name="salary_period"
          label="Per"
          profile={profile}
          errors={errors}
          options={[
            ["annual", "Year"],
            ["monthly", "Month"],
          ]}
        />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectInput
          name="notice_period"
          label="Notice period"
          profile={profile}
          errors={errors}
          options={NOTICE}
        />
        <ChoiceGroup legend="Willing to relocate?" orientation="horizontal">
          <Radio
            name="willing_to_relocate"
            value="yes"
            label="Yes"
            defaultChecked={relocate === "yes"}
          />
          <Radio
            name="willing_to_relocate"
            value="no"
            label="No"
            defaultChecked={relocate === "no"}
          />
          <Radio
            name="willing_to_relocate"
            value=""
            label="Prefer not to say"
            defaultChecked={relocate === ""}
          />
        </ChoiceGroup>
      </div>
    </div>
  );
}

const DIRECTION_ICONS: Record<string, IconName> = {
  grow_current: "trending-up",
  move_senior: "rocket",
  change_direction: "compass",
  leadership: "users",
  unsure: "help-circle",
};

export function DirectionFields({ profile, errors }: { profile: Profile; errors: FieldErrors }) {
  return (
    <div className="grid gap-6">
      <fieldset className="flex flex-col gap-2">
        <legend className="text-label-lg text-foreground mb-2">
          Where do you want your career to go next?
        </legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {DIRECTIONS.map(([value, text]) => (
            <OptionCard
              key={value}
              name="career_direction"
              value={value}
              label={text}
              icon={DIRECTION_ICONS[value]}
              defaultChecked={profile.career_direction === value}
            />
          ))}
        </div>
      </fieldset>
      <GroupError errors={errors} name="career_direction" />
      <TextInput
        name="target_role"
        label="Target role"
        description={
          profile.career_stage === "career_changer"
            ? "Required when you are changing career."
            : "Optional."
        }
        profile={profile}
        errors={errors}
        maxLength={100}
        required={profile.career_stage === "career_changer"}
      />
    </div>
  );
}

export function ProfileGroupFields({
  group,
  profile,
  options,
  errors,
}: {
  group: ProfileGroup;
  profile: Profile;
  options: ProfileOptions;
  errors: FieldErrors;
}) {
  if (group === "personal")
    return <PersonalFields profile={profile} options={options} errors={errors} />;
  if (group === "preferences")
    return <PreferenceFields profile={profile} options={options} errors={errors} />;
  return <DirectionFields profile={profile} errors={errors} />;
}
