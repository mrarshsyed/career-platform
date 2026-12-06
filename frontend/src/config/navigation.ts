/**
 * Centralized, typed navigation for every application area (Package 1).
 *
 * D-001: one Next.js codebase with logical separation. The candidate
 * application keeps its permanent `/career` path. Employer and Super Admin
 * will be served from their own subdomains; until host routing exists
 * (infrastructure, not yet approved) they live under internal path prefixes.
 * Every href is built from an area's `basePath`, so moving an area to a
 * subdomain changes one value here, not the components.
 *
 * No domain names are hardcoded. Statuses are honest: an item is
 * "unavailable" until its module is implemented and tested.
 */
import type { IconName } from "@/components/icons/icons";

export type AppArea = "public" | "candidate" | "employer" | "admin";

/** "unavailable": the route shows an explicit not-yet-available state. */
export type FeatureStatus = "available" | "unavailable";

export interface NavItem {
  /** Stable id; also the URL segment under the area's base path ("" for the area home). */
  readonly id: string;
  readonly segment: string;
  readonly label: string;
  readonly icon: IconName;
  readonly status: FeatureStatus;
  /** Delivery package that implements the module (docs/delivery/PRODUCTION_LAUNCH.md). */
  readonly plannedPackage: number;
  /** One sentence describing the planned module, shown on its unavailable page. */
  readonly summary: string;
}

export interface NavSection {
  readonly id: string;
  /** Visible section heading (admin and employer sidebars). */
  readonly label?: string;
  readonly items: readonly NavItem[];
}

export interface AreaNavigation {
  readonly area: Exclude<AppArea, "public">;
  readonly label: string;
  /** Path prefix inside this codebase. */
  readonly basePath: string;
  /** Planned production host model (D-001). Informational only. */
  readonly hosting: "apex-path" | "subdomain";
  readonly sections: readonly NavSection[];
  /** Header utilities (search, inbox, notifications, profile). */
  readonly utilities: readonly NavItem[];
}

function item(
  segment: string,
  label: string,
  icon: IconName,
  plannedPackage: number,
  summary: string,
  status: FeatureStatus = "unavailable",
): NavItem {
  return {
    id: segment || "home",
    segment,
    label,
    icon,
    status,
    plannedPackage,
    summary,
  };
}

export const candidateNavigation: AreaNavigation = {
  area: "candidate",
  label: "Candidate",
  basePath: "/career",
  hosting: "apex-path",
  sections: [
    {
      id: "main",
      items: [
        item(
          "",
          "Career Home",
          "home",
          4,
          "Your career dashboard: profile strength, analysis and next steps.",
          "available", // Package 4
        ),
        item(
          "opportunities",
          "Opportunities",
          "briefcase",
          5,
          "Open jobs from verified employers, compared with your saved profile.",
          "available", // Package 5A listing; 5B comparison and applying
        ),
        item(
          "applications",
          "Applications",
          "file-text",
          5,
          "Track the applications you have submitted and their status.",
          "available", // Package 5B: own applications and withdrawal
        ),
        item(
          "grow",
          "Grow",
          "trending-up",
          4,
          "Career paths, skill gaps and a prioritized plan from your profile.",
          "available", // Package 4
        ),
        item(
          "agent",
          "Career Agent",
          "bot",
          4,
          "A read-only career agent that answers from your own profile.",
          "available", // Package 4
        ),
      ],
    },
  ],
  utilities: [
    item("search", "Search", "search", 5, "Search across opportunities and your career workspace."),
    item("inbox", "Career Inbox", "inbox", 6, "Messages from employers and the platform."),
    item(
      "notifications",
      "Notifications",
      "bell",
      6,
      "Updates about your applications and account.",
    ),
    item(
      "profile",
      "Career Profile",
      "user",
      3,
      "Your Digital Twin: experience, skills and evidence.",
      "available", // Package 3: /career/profile
    ),
  ],
};

export const employerNavigation: AreaNavigation = {
  area: "employer",
  label: "Employer",
  basePath: "/employer",
  hosting: "subdomain",
  sections: [
    {
      id: "overview",
      items: [item("", "Dashboard", "dashboard", 5, "Hiring overview for your organization.")],
    },
    {
      id: "recruitment",
      label: "Recruitment",
      items: [
        item(
          "jobs",
          "Jobs",
          "briefcase",
          5,
          "Create, publish and manage job postings.",
          "available", // Package 5A
        ),
        item(
          "candidates",
          "Candidates",
          "users",
          5,
          "Applicants to your jobs, with explainable matching.",
        ),
        item(
          "pipeline",
          "Recruitment pipeline",
          "kanban",
          5,
          "Move applicants through your hiring stages.",
        ),
        item("interviews", "Interviews", "calendar", 5, "Schedule and track interviews."),
        item("offers", "Offers", "file-signature", 5, "Prepare and track offers."),
      ],
    },
    {
      id: "intelligence",
      label: "Intelligence",
      items: [
        item(
          "talent",
          "Talent discovery",
          "compass",
          5,
          "Consent-based discovery of candidates who opted in.",
        ),
        item(
          "intelligence",
          "Hiring intelligence",
          "sparkles",
          5,
          "Insights about your hiring activity.",
        ),
        item("reports", "Reports", "bar-chart", 5, "Recruitment reports for your organization."),
      ],
    },
    {
      id: "organization",
      label: "Organization",
      items: [
        item(
          "verification",
          "Verification",
          "shield",
          5,
          "Ask the platform team to verify your organization so its jobs can be published.",
          "available", // LP-6
        ),
        item(
          "settings",
          "Organization settings",
          "settings",
          5,
          "Company profile, verification, team members and roles.",
        ),
      ],
    },
  ],
  utilities: [
    item(
      "notifications",
      "Notifications",
      "bell",
      5,
      "Updates about jobs, applicants and your team.",
    ),
    item("account", "Account", "user", 2, "Your account and sign-in security."),
  ],
};

export const adminNavigation: AreaNavigation = {
  area: "admin",
  label: "Super Admin",
  basePath: "/admin",
  hosting: "subdomain",
  sections: [
    {
      id: "main",
      label: "Main",
      items: [
        item("", "Dashboard", "dashboard", 6, "Platform operations overview."),
        item(
          "organizations",
          "Organizations",
          "building",
          5,
          "Employer organizations and manual verification.",
          "available", // Package 5A: verification only
        ),
        item("users", "Users", "users", 6, "Platform user accounts."),
        item("candidates", "Candidates", "user", 6, "Candidate account administration."),
        item(
          "jobs",
          "Jobs",
          "briefcase",
          6,
          "Job moderation across organizations.",
          "available", // Package 6D: moderation holds
        ),
      ],
    },
    {
      id: "access",
      label: "Access",
      items: [
        item(
          "roles",
          "Roles and permissions",
          "shield",
          6,
          "Administrative roles and scoped permissions.",
        ),
      ],
    },
    {
      id: "platform",
      label: "Platform",
      items: [
        item(
          "master-data",
          "Master data",
          "layers",
          6,
          "Occupations and skills, their aliases and links.",
          "available", // Package 6B: occupations, skills and links only
        ),
        item(
          "ai",
          "AI management",
          "sparkles",
          6,
          "AI gateway state, emergency switch, token budgets and usage.",
          "available", // Package 6C: emergency switch, budgets and usage only
        ),
        item("assessments", "Assessments", "award", 6, "Assessment configuration."),
        item("analytics", "Analytics and reports", "bar-chart", 6, "Scoped platform analytics."),
        item("communications", "Communications", "mail", 6, "Email templates and delivery queues."),
      ],
    },
    {
      id: "governance",
      label: "Governance",
      items: [
        item(
          "security",
          "Security and audit",
          "lock",
          6,
          "Audit trail, security events and privacy requests.",
        ),
        item("settings", "Platform settings", "settings", 6, "Platform-wide configuration."),
      ],
    },
  ],
  utilities: [
    item("notifications", "Notifications", "bell", 6, "Operational alerts."),
    item("account", "Account", "user", 2, "Your administrator account and MFA."),
  ],
};

export const areaNavigations = {
  candidate: candidateNavigation,
  employer: employerNavigation,
  admin: adminNavigation,
} as const;

/** Absolute in-app href for an item of an area. */
export function hrefFor(navigation: AreaNavigation, navItem: Pick<NavItem, "segment">): string {
  return navItem.segment ? `${navigation.basePath}/${navItem.segment}` : navigation.basePath;
}

export function allItems(navigation: AreaNavigation): NavItem[] {
  return [...navigation.sections.flatMap((section) => section.items), ...navigation.utilities];
}

/** Finds the item for a URL segment ("" for the area home). */
export function findItem(navigation: AreaNavigation, segment: string): NavItem | undefined {
  return allItems(navigation).find((navItem) => navItem.segment === segment);
}

/** Whether `pathname` belongs to `href` (exact for area homes, prefix otherwise). */
export function isActivePath(pathname: string, href: string, basePath: string): boolean {
  if (href === basePath) return pathname === basePath || pathname === `${basePath}/`;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Public website navigation: in-page anchors only until public pages exist. */
export const publicNavigation = [
  { id: "capabilities", label: "Capabilities", href: "/#capabilities" },
  { id: "how-it-works", label: "How it works", href: "/#how-it-works" },
  { id: "status", label: "Availability", href: "/#availability" },
] as const;
