import { describe, expect, it } from "vitest";
import { iconNames } from "@/components/icons/icons";
import {
  adminNavigation,
  allItems,
  areaNavigations,
  candidateNavigation,
  employerNavigation,
  findItem,
  hrefFor,
  isActivePath,
  publicNavigation,
} from "./navigation";

describe("navigation configuration", () => {
  it("covers the destinations required by Package 1", () => {
    const labels = (nav: typeof candidateNavigation) => allItems(nav).map((item) => item.label);
    expect(labels(candidateNavigation)).toEqual(
      expect.arrayContaining([
        "Career Home",
        "Opportunities",
        "Applications",
        "Grow",
        "Career Agent",
        "Search",
        "Career Inbox",
        "Notifications",
        "Career Profile",
      ]),
    );
    expect(labels(employerNavigation)).toEqual(
      expect.arrayContaining([
        "Dashboard",
        "Jobs",
        "Candidates",
        "Recruitment pipeline",
        "Interviews",
        "Offers",
        "Talent discovery",
        "Hiring intelligence",
        "Reports",
        "Organization settings",
      ]),
    );
    expect(labels(adminNavigation)).toEqual(
      expect.arrayContaining([
        "Dashboard",
        "Organizations",
        "Users",
        "Candidates",
        "Jobs",
        "Roles and permissions",
        "Master data",
        "AI management",
        "Assessments",
        "Analytics and reports",
        "Communications",
        "Security and audit",
        "Platform settings",
      ]),
    );
  });

  it("keeps segments unique per area, uses known icons and URL-safe segments", () => {
    for (const nav of Object.values(areaNavigations)) {
      const segments = allItems(nav).map((item) => item.segment);
      expect(new Set(segments).size).toBe(segments.length);
      for (const item of allItems(nav)) {
        expect(iconNames).toContain(item.icon);
        expect(item.segment).toMatch(/^[a-z-]*$/);
        expect(item.summary.length).toBeGreaterThan(10);
      }
    }
  });

  it("marks every module unavailable until it is implemented (no operational claims)", () => {
    const available = Object.values(areaNavigations).flatMap((nav) =>
      allItems(nav)
        .filter((item) => item.status === "available")
        .map((item) => `${nav.area}:${item.id}`),
    );
    // Package 3: the Career Profile (Digital Twin). Package 4: Career Home, Grow
    // (paths, gaps and plan) and the read-only Career Agent. Package 5A: employer Jobs,
    // admin Organizations (verification) and candidate Opportunities (listing only).
    // Package 5B: candidate Applications (and comparisons on Opportunities).
    // Package 6B: admin Master data (occupations, skills and links).
    // Package 6C: admin AI management (emergency switch, budgets and usage).
    // Package 6D: admin Jobs (moderation holds).
    expect(available.sort()).toEqual(
      [
        "admin:ai",
        "admin:jobs",
        "admin:master-data",
        "admin:organizations",
        "candidate:agent",
        "candidate:applications",
        "candidate:grow",
        "candidate:home",
        "candidate:opportunities",
        "candidate:profile",
        "employer:jobs",
        "employer:verification",
      ].sort(),
    );
  });

  it("follows D-001: candidate under /career, employer and admin prepared for subdomains", () => {
    expect(candidateNavigation).toMatchObject({ basePath: "/career", hosting: "apex-path" });
    expect(employerNavigation.hosting).toBe("subdomain");
    expect(adminNavigation.hosting).toBe("subdomain");
    const all = JSON.stringify([areaNavigations, publicNavigation]);
    expect(all).not.toMatch(/https?:\/\//);
  });

  it("builds hrefs from the base path", () => {
    expect(hrefFor(candidateNavigation, { segment: "" })).toBe("/career");
    expect(hrefFor(adminNavigation, { segment: "users" })).toBe("/admin/users");
    expect(findItem(employerNavigation, "pipeline")?.label).toBe("Recruitment pipeline");
    expect(findItem(employerNavigation, "missing")).toBeUndefined();
  });

  it("detects the active path without matching the area home everywhere", () => {
    expect(isActivePath("/career", "/career", "/career")).toBe(true);
    expect(isActivePath("/career/grow", "/career", "/career")).toBe(false);
    expect(isActivePath("/career/grow", "/career/grow", "/career")).toBe(true);
    expect(isActivePath("/career/grow/skills", "/career/grow", "/career")).toBe(true);
    expect(isActivePath("/career/growth", "/career/grow", "/career")).toBe(false);
  });

  it("links the public navigation only to in-page anchors that exist on the landing page", () => {
    expect(publicNavigation.map((item) => item.href)).toEqual([
      "/#capabilities",
      "/#how-it-works",
      "/#availability",
    ]);
  });
});
