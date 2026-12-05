/** Synthetic fixtures for the Package 5B candidate screens (no real personal data). */
import type { Application, ApplicationPreview, SharedProfile } from "./applications-api";
import type { CandidateJob, Comparison } from "./jobs-api";

export const JOB_ID = "22222222-2222-2222-2222-222222222222";
export const APPLICATION_ID = "33333333-3333-3333-3333-333333333333";

export const comparison: Comparison = {
  rules: "comparison-v1",
  aspects: [
    {
      aspect: "workplace_type",
      status: "matches_preference",
      job_value: "remote",
      facts: [
        {
          field: "work_arrangements",
          label: "Preferred work arrangements",
          value: ["remote", "hybrid"],
        },
      ],
      text: "You prefer remote or hybrid work, and this job is remote.",
    },
    {
      aspect: "salary",
      status: "below_expectation",
      job_value: { min: "10000.00", max: "15000.00" },
      facts: [{ field: "salary_min", label: "Minimum salary expectation", value: "18000.00" }],
      text: "The job's maximum of 15,000 AED is below your expectation of 18,000 AED.",
    },
    {
      aspect: "requirements",
      status: "not_stated",
      job_value: null,
      facts: [],
      text: "The employer has not stated structured requirements for this job.",
    },
  ],
  missing_information: [
    {
      field: "desired_roles",
      text: "Add desired roles or a target role to compare job titles.",
      href: "/career/profile",
    },
  ],
};

export const job: CandidateJob = {
  id: JOB_ID,
  title: "Synthetic Data Analyst",
  description: "Synthetic description.",
  employment_type: "full_time",
  workplace_type: "remote",
  location: { city: "Dubai", country: "AE" },
  salary: { min: "10000.00", max: "15000.00", currency: "AED", period: "monthly" },
  organization: { name: "Acme" },
  published_at: "2026-12-01T10:00:00Z",
  expires_at: "2026-12-31T23:59:59Z",
  comparison,
  application: null,
};

export const shared: SharedProfile = {
  version: 1,
  contact: {
    full_name: "Casey Candidate",
    email: "casey@example.test",
    phone: "",
    city: "Dubai",
    country: "AE",
  },
  headline: "Data analyst",
  summary: "Synthetic summary.",
  experience: [
    {
      title: "Analyst",
      company: "Example Co",
      location: "Dubai",
      start_month: "2022-01",
      end_month: null,
      is_current: true,
      description: "",
    },
  ],
  education: [],
  skills: [{ name: "SQL", proficiency: "advanced" }],
  languages: [],
  certifications: [],
  cover_note: "",
};

export const preview: ApplicationPreview = {
  job,
  job_revision: 3,
  profile_revision: 7,
  shared,
  missing: ["phone", "education", "languages", "certifications"],
  existing_application: null,
};

export const application: Application = {
  id: APPLICATION_ID,
  status: "submitted",
  submitted_at: "2026-12-05T10:00:00Z",
  withdrawn_at: null,
  status_changed_at: "2026-12-05T10:00:00Z",
  profile_revision: 7,
  job: {
    id: JOB_ID,
    title: "Synthetic Data Analyst",
    organization: { name: "Acme" },
    location: { city: "Dubai", country: "AE" },
    employment_type: "full_time",
    workplace_type: "remote",
  },
  job_available: true,
  shared: { ...shared, cover_note: "Synthetic note." },
};
