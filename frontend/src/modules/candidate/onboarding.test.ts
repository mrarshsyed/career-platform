import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/client";
import type { Profile, Strength } from "./api";
import { fieldErrors, staleProfile } from "./errors";
import {
  CHOOSE_PATH,
  nextStep,
  previousStep,
  progressOf,
  resumeStep,
  stepsFor,
} from "./onboarding-steps";
import { changedValues, readGroup } from "./profile-forms";
import { entrySummary, readEntry } from "./section-editor";
import { blockingItems, strengthBand, strengthLabel, STRENGTH_LABELS } from "./strength";

describe("onboarding step machine", () => {
  it("lists the steps of each path after the path choice", () => {
    expect(stepsFor(null)).toEqual([CHOOSE_PATH]);
    expect(stepsFor("manual")).toEqual([
      CHOOSE_PATH,
      "personal",
      "experience",
      "education",
      "skills",
      "languages",
      "preferences",
      "direction",
      "review",
    ]);
    expect(stepsFor("cv").slice(1, 4)).toEqual(["upload", "review_extraction", "personal"]);
  });

  it("resumes at the saved step, or the path's first step if the saved one is not on it", () => {
    expect(resumeStep("manual", "skills")).toBe("skills");
    expect(resumeStep("manual", "upload")).toBe("personal");
    expect(resumeStep("cv", "review_extraction")).toBe("review_extraction");
    expect(resumeStep(null, CHOOSE_PATH)).toBe(CHOOSE_PATH);
  });

  it("moves forward and back within the path", () => {
    expect(nextStep("manual", "personal")).toBe("experience");
    expect(nextStep("manual", "review")).toBeNull();
    expect(previousStep("manual", "personal")).toBe(CHOOSE_PATH);
    expect(previousStep("cv", "personal")).toBe("review_extraction");
    expect(progressOf("manual", "education")).toEqual({ index: 3, total: 8 });
    expect(progressOf("cv", "upload")).toEqual({ index: 1, total: 10 });
  });
});

describe("profile strength labels", () => {
  it("has a label for every key the backend sends", () => {
    for (const key of [
      "full_name",
      "location",
      "career_stage",
      "headline",
      "summary",
      "experience",
      "education",
      "skills",
      "skills_five",
      "languages",
      "preferences",
      "target_role",
      "career_direction",
      "cv",
    ]) {
      expect(STRENGTH_LABELS[key]).toBeTruthy();
    }
    expect(strengthLabel("unknown_key")).toBe("unknown_key");
  });

  it("bands the score in words and lists blocking items in order", () => {
    expect(strengthBand(0)).toBe("getting_started");
    expect(strengthBand(55)).toBe("developing");
    expect(strengthBand(85)).toBe("strong");
    expect(strengthBand(100)).toBe("complete");
    const strength: Strength = {
      version: "profile-strength-v1",
      score: 40,
      required: [
        { key: "full_name", met: true, step: "personal" },
        { key: "location", met: false, step: "personal" },
        { key: "skills", met: false, step: "skills" },
        { key: "cv", met: false, step: "review" },
      ],
      recommended: [],
      missing_required: ["location", "skills", "cv"],
      blocking: ["location", "skills"],
    };
    expect(blockingItems(strength).map((i) => i.key)).toEqual(["location", "skills"]);
  });
});

describe("profile forms", () => {
  it("reads preferences into API values", () => {
    const data = new FormData();
    data.set("desired_roles", "Analyst, Data scientist ,, ");
    data.set("preferred_locations", "Dubai");
    data.append("work_arrangements", "hybrid");
    data.append("work_arrangements", "remote");
    data.set("salary_min", "");
    data.set("willing_to_relocate", "yes");
    const values = readGroup("preferences", data);
    expect(values.desired_roles).toEqual(["Analyst", "Data scientist"]);
    expect(values.work_arrangements).toEqual(["hybrid", "remote"]);
    expect(values.salary_min).toBeNull();
    expect(values.willing_to_relocate).toBe(true);
  });

  it("sends only changed values", () => {
    const profile = { full_name: "Ada", headline: "", desired_roles: ["A"] } as unknown as Profile;
    expect(
      changedValues(profile, { full_name: "Ada", headline: "New", desired_roles: ["A"] }),
    ).toEqual({ headline: "New" });
  });

  it("builds section bodies with null months and no end date for a current role", () => {
    const data = new FormData();
    data.set("title", " Analyst ");
    data.set("company", "Example LLC");
    data.set("start_month", "2021-03");
    data.set("end_month", "2022-01");
    data.set("is_current", "on");
    const body = readEntry("experience", data);
    expect(body).toMatchObject({
      title: "Analyst",
      start_month: "2021-03",
      end_month: null,
      is_current: true,
      location: "",
    });
    const education = new FormData();
    education.set("institution", "Example University");
    expect(readEntry("education", education).start_month).toBeNull();
  });

  it("summarises entries for the list", () => {
    const summary = entrySummary("experience", {
      id: "1",
      source: "manual",
      title: "Analyst",
      company: "Example LLC",
      start_month: "2021-03",
      end_month: null,
      is_current: true,
      location: "Dubai",
    });
    expect(summary.title).toBe("Analyst · Example LLC");
    expect(summary.meta).toBe("Mar 2021 – Present · Dubai");
  });
});

describe("error handling", () => {
  it("flattens list field errors and labels duplicates", () => {
    const error = new ApiError(400, {
      code: "invalid_request",
      message: "invalid",
      fields: { desired_roles: { "0": ["Too long."] } as never, name: ["duplicate"] },
    });
    expect(fieldErrors(error)).toEqual({
      desired_roles: ["Too long."],
      name: ["You have already added this."],
    });
  });

  it("returns the current profile from a stale revision conflict", () => {
    const profile = { revision: 7 } as Profile;
    const error = new ApiError(409, { code: "stale_revision", message: "stale" }, { profile });
    expect(staleProfile(error)).toBe(profile);
    expect(staleProfile(new Error("x"))).toBeNull();
  });
});
