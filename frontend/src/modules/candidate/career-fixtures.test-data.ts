/** Synthetic analysis payloads for the Package 4 unit tests (example data only). */
import type { CareerAnalysis } from "./career-api";

const NOTICE =
  "Test fixture data: synthetic roles and requirements written for testing, not market data.";

export const emptyAnalysis: CareerAnalysis = {
  version: "career-analysis-v1",
  profile_revision: 1,
  computed_at: "2026-12-05T10:00:00Z",
  catalogue: { id: "fixture-roles-v1", fixture: true, available: true, notice: NOTICE },
  level: {
    status: "insufficient_information",
    level: null,
    label: null,
    basis: ["Your profile has no experience entries, so there is nothing to base a level on."],
    evidence: [],
    missing: ["experience"],
  },
  strengths: { status: "insufficient_information", items: [] },
  missing_information: [
    {
      key: "experience",
      text: "Add your work experience so your level and paths can be estimated.",
      link: { label: "Add experience", href: "/career/onboarding?step=experience" },
    },
  ],
  paths: {
    status: "insufficient_information",
    reason: null,
    unmatched_targets: [],
    items: [],
    missing: [],
  },
  action_plan: [
    {
      id: "complete-setup",
      priority: 1,
      title: "Set up your career profile",
      reason: "Your profile is empty, so nothing can be analysed yet.",
      evidence: [],
      link: { label: "Start setting up", href: "/career/onboarding" },
    },
  ],
  facts: {},
};

const basis = "Synthetic requirement written for testing (fixture-roles-v1).";

export const fullAnalysis: CareerAnalysis = {
  ...emptyAnalysis,
  profile_revision: 7,
  level: {
    status: "estimated",
    level: "mid_level",
    label: "Mid-level",
    basis: ["About 4 years of experience across 1 role, with overlapping periods counted once."],
    evidence: ["experience:e1"],
    missing: [],
  },
  strengths: {
    status: "available",
    items: [
      {
        kind: "skill_in_practice",
        text: "SQL, used in your role as Data Analyst.",
        evidence: ["skill:s1", "experience:e1"],
      },
    ],
  },
  missing_information: [],
  paths: {
    status: "available",
    reason: null,
    unmatched_targets: ["Marine Biologist"],
    missing: [],
    items: [
      {
        role: {
          id: "senior-data-analyst",
          title: "Senior Data Analyst",
          family: "data",
          level: "senior",
        },
        fit: [
          {
            text: "A common next step from your role as Data Analyst.",
            evidence: ["experience:e1"],
          },
        ],
        requirements: [
          {
            id: "sql",
            kind: "skill",
            name: "SQL",
            importance: "core",
            status: "below_level",
            detail: "You list SQL at intermediate level; this role asks for at least advanced.",
            evidence: ["skill:s1"],
            basis,
          },
          {
            id: "python",
            kind: "skill",
            name: "Python",
            importance: "core",
            status: "mentioned_not_listed",
            detail: "Mentioned in your role as Data Analyst, but not listed as a skill.",
            evidence: ["experience:e1"],
            basis,
          },
          {
            id: "stakeholder-management",
            kind: "skill",
            name: "Stakeholder management",
            importance: "helpful",
            status: "not_mentioned",
            detail: "Your profile does not mention this.",
            evidence: [],
            basis,
          },
          {
            id: "excel",
            kind: "skill",
            name: "Excel",
            importance: "core",
            status: "level_unconfirmed",
            detail: "You list Excel without a level; this role asks for at least advanced.",
            evidence: ["skill:s3"],
            basis,
          },
          {
            id: "degree",
            kind: "education",
            name: "Degree in a quantitative field",
            importance: "helpful",
            status: "not_matched",
            detail: "You list BA in History; the field differs from what this role asks for.",
            evidence: ["education:d1"],
            basis,
          },
          {
            id: "data-visualisation",
            kind: "skill",
            name: "Data visualisation",
            importance: "core",
            status: "met",
            detail: "You list Tableau.",
            evidence: ["skill:s2"],
            basis,
          },
        ],
      },
    ],
  },
  action_plan: [
    {
      id: "list-python",
      priority: 1,
      title: "List Python as a skill",
      reason: "Mentioned in your role as Data Analyst, but not listed as a skill.",
      evidence: ["experience:e1"],
      link: { label: "Edit skills", href: "/career/profile#profile-skills" },
    },
    {
      id: "build-sql",
      priority: 2,
      title: "Build SQL",
      reason: "Below the required level.",
      evidence: ["skill:s1"],
      link: { label: "See the path", href: "/career/grow" },
    },
    { id: "a3", priority: 3, title: "Third action", reason: "r", evidence: [], link: null },
    { id: "a4", priority: 4, title: "Fourth action", reason: "r", evidence: [], link: null },
  ],
  facts: {
    "experience:e1": {
      kind: "experience",
      label: "Data Analyst at Example Ltd",
      source: "cv_confirmed",
    },
    "skill:s1": { kind: "skill", label: "SQL (Intermediate)", source: "manual" },
    "skill:s2": { kind: "skill", label: "Tableau", source: "manual" },
    "skill:s3": { kind: "skill", label: "Excel", source: "manual" },
    "education:d1": {
      kind: "education",
      label: "BA History, Example University",
      source: "manual",
    },
  },
};

/** Production: no approved role catalogue, so no fixture-derived paths or actions. */
export const noCatalogueAnalysis: CareerAnalysis = {
  ...fullAnalysis,
  catalogue: {
    id: null,
    fixture: false,
    available: false,
    notice:
      "Career path recommendations are not available yet: no approved role catalogue is configured.",
  },
  paths: {
    status: "unavailable",
    reason: "no_approved_catalogue",
    unmatched_targets: [],
    items: [],
    missing: [],
  },
  action_plan: [
    {
      id: "missing-skill_levels",
      priority: 1,
      title: "Add skill levels",
      reason: "Add a level to each skill.",
      evidence: [],
      link: { label: "Add skill levels", href: "/career/profile#profile-skills" },
    },
  ],
};
