import { describe, expect, it } from "vitest";
import { checkFile, isSettling, pipelineView, type CvDocument, type Draft } from "./documents-api";
import {
  acceptedCount,
  buildConfirmBody,
  initialReview,
  mergeReview,
  type Review,
} from "./review-model";

function doc(overrides: Partial<CvDocument> = {}): CvDocument {
  return {
    id: "d1",
    original_name: "cv.pdf",
    content_type: "application/pdf",
    size: 1000,
    created_at: "2026-01-01T00:00:00Z",
    scan_state: "quarantined",
    extraction: {
      state: "waiting_for_scan",
      attempts: 0,
      max_attempts: 3,
      error_code: null,
      retry_allowed: false,
    },
    draft: null,
    ...overrides,
  };
}

function extraction(state: NonNullable<CvDocument["extraction"]>["state"]) {
  return { state, attempts: 1, max_attempts: 3, error_code: null, retry_allowed: false };
}

const draft: Draft = {
  id: "dr1",
  document_id: "d1",
  state: "pending_review",
  provider: "test",
  synthetic: true,
  profile_revision: 7,
  data: {
    personal: { full_name: "Layla Example", headline: "Data Analyst", city: "Dubai" },
    experience: [
      {
        item_id: "e1",
        title: "Data Analyst",
        company: "Example Co",
        location: "",
        start_month: "2021-03",
        end_month: "2023-01",
        is_current: true,
        description: "",
      },
    ],
    education: [],
    skills: [
      { item_id: "s1", name: "SQL", proficiency: "" },
      { item_id: "s2", name: "Python", proficiency: "" },
    ],
    languages: [],
    certifications: [],
  },
  conflicts: [{ field: "headline", current: "My own headline", extracted: "Data Analyst" }],
};

describe("pipelineView", () => {
  it("maps scan and extraction states to what the candidate sees", () => {
    expect(pipelineView(doc())).toBe("scanning");
    expect(pipelineView(doc({ scan_state: "scanning" }))).toBe("scanning");
    expect(pipelineView(doc({ scan_state: "infected" }))).toBe("blocked");
    expect(pipelineView(doc({ scan_state: "scan_failed" }))).toBe("blocked");
    expect(pipelineView(doc({ scan_state: "clean", extraction: extraction("pending") }))).toBe(
      "extracting",
    );
    expect(pipelineView(doc({ scan_state: "clean", extraction: extraction("running") }))).toBe(
      "extracting",
    );
    expect(pipelineView(doc({ scan_state: "clean", extraction: extraction("failed") }))).toBe(
      "failed",
    );
    expect(pipelineView(doc({ scan_state: "clean", extraction: extraction("unavailable") }))).toBe(
      "unavailable",
    );
    expect(
      pipelineView(doc({ scan_state: "clean", draft: { id: "x", state: "pending_review" } })),
    ).toBe("review_ready");
    expect(pipelineView(doc({ draft: { id: "x", state: "confirmed" } }))).toBe("confirmed");
    expect(pipelineView(doc({ draft: { id: "x", state: "rejected" } }))).toBe("rejected");
  });

  it("keeps polling only while the state can change on its own", () => {
    expect(isSettling("scanning")).toBe(true);
    expect(isSettling("extracting")).toBe(true);
    for (const view of ["blocked", "failed", "unavailable", "review_ready", "confirmed"] as const) {
      expect(isSettling(view)).toBe(false);
    }
  });
});

describe("checkFile", () => {
  const file = (name: string, type: string, size: number) =>
    new File([new Uint8Array(size)], name, { type });

  it("accepts PDF and DOCX within the size limit", () => {
    expect(checkFile(file("cv.pdf", "application/pdf", 10))).toBeNull();
    expect(checkFile(file("CV.DOCX", "", 10))).toBeNull();
  });

  it("refuses other types, empty files and files over 10 MB", () => {
    expect(checkFile(file("cv.png", "image/png", 10))).toMatch(/PDF or Word/);
    expect(checkFile(file("cv.pdf", "application/pdf", 0))).toMatch(/empty/);
    expect(checkFile(file("cv.pdf", "application/pdf", 10 * 1024 * 1024 + 1))).toMatch(/10 MB/);
  });
});

describe("review model", () => {
  it("accepts every item but keeps conflicting confirmed values by default", () => {
    const review = initialReview(draft);
    expect(review.personal.headline).toMatchObject({ accept: false, replace: false });
    expect(review.personal.full_name).toMatchObject({ accept: true, current: null });
    expect(acceptedCount(review)).toBe(3);
    const body = buildConfirmBody(review, 7);
    expect(body.profile_revision).toBe(7);
    expect(body.personal).toEqual({ full_name: "Layla Example", city: "Dubai" });
    expect(body.replace).toBeUndefined();
    // A current role never carries an end month.
    expect(body.experience?.[0]).toMatchObject({
      item_id: "e1",
      end_month: null,
      is_current: true,
    });
    expect(body.education).toBeUndefined();
  });

  it("sends only accepted items and replaces a conflict only when chosen", () => {
    const review = initialReview(draft);
    const edited: Review = {
      personal: {
        ...review.personal,
        headline: {
          value: "Data Analyst",
          accept: false,
          replace: true,
          current: "My own headline",
        },
        city: { value: "Dubai", accept: false, replace: false, current: null },
      },
      sections: {
        ...review.sections,
        skills: {
          s1: { accept: false, values: { name: "SQL", proficiency: "" } },
          s2: { accept: true, values: { name: " Python ", proficiency: "advanced" } },
        },
      },
    };
    const body = buildConfirmBody(edited, 7);
    expect(body.personal).toEqual({ full_name: "Layla Example", headline: "Data Analyst" });
    expect(body.replace).toEqual(["headline"]);
    expect(body.skills).toEqual([{ item_id: "s2", name: "Python", proficiency: "advanced" }]);
    expect(acceptedCount(edited)).toBe(2);
  });

  it("keeps the candidate's choices when the draft is refreshed after a stale revision", () => {
    const review = initialReview(draft);
    const chosen: Review = {
      personal: {
        ...review.personal,
        headline: {
          value: "Data Analyst",
          accept: false,
          replace: true,
          current: "My own headline",
        },
        full_name: { value: "Layla E.", accept: true, replace: false, current: null },
        city: { value: "Dubai", accept: false, replace: false, current: null },
      },
      sections: {
        ...review.sections,
        skills: {
          s1: { accept: false, values: { name: "SQL", proficiency: "" } },
          s2: { accept: true, values: { name: "Python 3", proficiency: "advanced" } },
        },
      },
    };
    // Another device set the headline (a new current value) and the full name.
    const fresh: Draft = {
      ...draft,
      profile_revision: 9,
      conflicts: [
        { field: "headline", current: "Set on my phone", extracted: "Data Analyst" },
        { field: "full_name", current: "Layla Phone", extracted: "Layla Example" },
      ],
    };
    const merged = mergeReview(chosen, fresh);
    // Edits and accept/reject carry over by item.
    expect(merged.sections.skills).toEqual(chosen.sections.skills);
    expect(merged.personal.city).toMatchObject({ accept: false, current: null });
    // A replace chosen against an older value is not applied to the newer one.
    expect(merged.personal.headline).toMatchObject({ replace: false, current: "Set on my phone" });
    // A value that now conflicts keeps the candidate's edit but keeps the newer data.
    expect(merged.personal.full_name).toMatchObject({
      value: "Layla E.",
      replace: false,
      current: "Layla Phone",
    });
    const body = buildConfirmBody(merged, fresh.profile_revision);
    expect(body.profile_revision).toBe(9);
    expect(body.personal).toBeUndefined();
    expect(body.skills).toEqual([{ item_id: "s2", name: "Python 3", proficiency: "advanced" }]);
  });

  it("keeps a replace choice when the confirmed value did not change", () => {
    const review = initialReview(draft);
    const chosen: Review = {
      ...review,
      personal: {
        ...review.personal,
        headline: {
          value: "Data Analyst",
          accept: false,
          replace: true,
          current: "My own headline",
        },
      },
    };
    const merged = mergeReview(chosen, { ...draft, profile_revision: 8 });
    expect(merged.personal.headline).toMatchObject({ replace: true });
    expect(buildConfirmBody(merged, 8).replace).toEqual(["headline"]);
  });
});
