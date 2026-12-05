import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import type { CvDocument, Draft } from "./documents-api";

const server = vi.hoisted(() => ({
  documents: [] as CvDocument[],
  retries: 0,
  confirms: [] as unknown[],
  draft: null as Draft | null,
  confirmErrors: [] as Error[],
}));

vi.mock("./documents-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./documents-api")>();
  return {
    ...actual,
    documentsApi: {
      ...actual.documentsApi,
      get: () => Promise.resolve(server.documents.shift()),
      retry: () => {
        server.retries += 1;
        return Promise.resolve(server.documents.shift());
      },
      draft: () => Promise.resolve(server.draft),
      confirm: (_id: string, body: unknown) => {
        server.confirms.push(body);
        const failure = server.confirmErrors.shift();
        if (failure) return Promise.reject(failure);
        return Promise.resolve({ profile: {}, decision: {} });
      },
    },
  };
});

const { CvUploader, DraftReview, POLL_MS } = await import("./cv-steps");

const WAITING: NonNullable<CvDocument["extraction"]> = {
  state: "waiting_for_scan",
  attempts: 0,
  max_attempts: 3,
  error_code: null,
  retry_allowed: false,
};

function doc(overrides: Partial<CvDocument> = {}): CvDocument {
  return {
    id: "d1",
    original_name: "synthetic-cv.pdf",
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

beforeEach(() => {
  server.documents = [];
  server.retries = 0;
  server.confirms = [];
  server.confirmErrors = [];
});

afterEach(() => {
  vi.useRealTimers();
});

describe("CvUploader states", () => {
  it("polls from scanning to review ready", async () => {
    vi.useFakeTimers();
    const onReview = vi.fn();
    server.documents = [
      doc({ scan_state: "clean", extraction: { ...WAITING, state: "running" } }),
      doc({ scan_state: "clean", draft: { id: "x", state: "pending_review" } }),
    ];
    render(<CvUploader initial={doc()} onReview={onReview} />);
    expect(screen.getByText("Running a security scan on your file…")).toBeInTheDocument();
    expect(screen.queryByLabelText(/Upload a different CV/)).not.toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(POLL_MS);
    });
    expect(screen.getByText("Reading your CV…")).toBeInTheDocument();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(POLL_MS);
    });
    expect(screen.getByText("Your CV has been read")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Check the details" }));
    expect(onReview).toHaveBeenCalledOnce();
  });

  it("keeps manual entry available when the file is blocked", () => {
    const onManual = vi.fn();
    render(<CvUploader initial={doc({ scan_state: "infected" })} onManual={onManual} />);
    expect(screen.getByText("This file did not pass the security check")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Try again/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Enter details manually" }));
    expect(onManual).toHaveBeenCalledOnce();
    expect(screen.getByLabelText(/Upload a different CV/)).toBeInTheDocument();
  });

  it("offers a bounded retry and manual entry when extraction fails", async () => {
    const failed = doc({
      scan_state: "clean",
      extraction: {
        state: "failed",
        attempts: 1,
        max_attempts: 3,
        error_code: "ai_timeout",
        retry_allowed: true,
      },
    });
    server.documents = [
      doc({ scan_state: "clean", extraction: { ...WAITING, attempts: 1, state: "pending" } }),
    ];
    render(<CvUploader initial={failed} onManual={vi.fn()} />);
    expect(screen.getByText("Reading your CV took too long.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enter details manually" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again (2 attempts left)" }));
    await waitFor(() => {
      expect(screen.getByText("Reading your CV…")).toBeInTheDocument();
    });
    expect(server.retries).toBe(1);
  });

  it("shows unavailable without a retry once attempts are used", () => {
    render(
      <CvUploader
        initial={doc({
          scan_state: "clean",
          extraction: {
            state: "unavailable",
            attempts: 3,
            max_attempts: 3,
            error_code: "ai_disabled",
            retry_allowed: false,
          },
        })}
        onManual={vi.fn()}
      />,
    );
    expect(screen.getByText("CV reading is not available")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Try again/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enter details manually" })).toBeInTheDocument();
  });

  it("refuses an unsupported file before uploading", () => {
    render(<CvUploader initial={null} onManual={vi.fn()} />);
    const input = screen.getByLabelText(/Choose your CV/);
    fireEvent.change(input, {
      target: { files: [new File(["x"], "photo.png", { type: "image/png" })] },
    });
    expect(screen.getByText("Upload a PDF or Word (.docx) file.")).toBeInTheDocument();
  });
});

describe("DraftReview", () => {
  it("confirms only the accepted items and keeps a conflicting value by default", async () => {
    const draft: Draft = {
      id: "dr1",
      document_id: "d1",
      state: "pending_review",
      provider: "test",
      synthetic: true,
      profile_revision: 4,
      data: {
        personal: { headline: "Data Analyst" },
        experience: [],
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
    server.draft = draft;
    const onDone = vi.fn();
    render(<DraftReview documentId="d1" onDone={onDone} />);
    expect(await screen.findByText("Synthetic test output")).toBeInTheDocument();
    const python = screen
      .getAllByRole("checkbox")
      .find((box) => box.closest("li, fieldset, div")?.textContent.includes("Python"));
    if (!python) throw new Error("Python checkbox not found");
    fireEvent.click(python);
    fireEvent.click(screen.getByRole("button", { name: /Add .* to my profile|Confirm/ }));
    await waitFor(() => {
      expect(onDone).toHaveBeenCalledWith("confirmed");
    });
    expect(server.confirms).toEqual([
      { profile_revision: 4, skills: [{ item_id: "s1", name: "SQL", proficiency: "" }] },
    ]);
  });

  it("keeps the review choices when another device changed the profile", async () => {
    const draft: Draft = {
      id: "dr1",
      document_id: "d1",
      state: "pending_review",
      provider: "test",
      synthetic: true,
      profile_revision: 4,
      data: {
        personal: { headline: "Data Analyst" },
        experience: [],
        education: [],
        skills: [
          { item_id: "s1", name: "SQL", proficiency: "" },
          { item_id: "s2", name: "Python", proficiency: "" },
        ],
        languages: [],
        certifications: [],
      },
      conflicts: [],
    };
    // The phone set a headline after this review loaded: the server refuses with the
    // refreshed draft, where the headline now conflicts with the newer value.
    const fresh: Draft = {
      ...draft,
      profile_revision: 6,
      conflicts: [{ field: "headline", current: "Set on my phone", extracted: "Data Analyst" }],
    };
    server.draft = draft;
    server.confirmErrors = [
      new ApiError(
        409,
        {
          code: "stale_revision",
          message:
            "Your profile changed on another device. Check the latest details and try again.",
        },
        { error: { code: "stale_revision" }, profile: {}, draft: fresh },
      ),
    ];
    const onDone = vi.fn();
    render(<DraftReview documentId="d1" onDone={onDone} />);
    expect(await screen.findByText("Synthetic test output")).toBeInTheDocument();
    const pythonBox = () => {
      const box = screen
        .getAllByRole("checkbox")
        .find((b) => b.closest("li, fieldset, div")?.textContent.includes("Python"));
      if (!box) throw new Error("Python checkbox not found");
      return box;
    };
    fireEvent.click(pythonBox());
    fireEvent.click(screen.getByRole("button", { name: /Add .* to my profile|Confirm/ }));

    expect(await screen.findByText(/changed on another device/)).toBeInTheDocument();
    expect(onDone).not.toHaveBeenCalled();
    // The rejected item stays rejected; the newer headline is kept unless chosen again.
    expect(pythonBox()).not.toBeChecked();
    expect(
      screen.getByRole("radio", { name: /Keep my current value: Set on my phone/ }),
    ).toBeChecked();

    fireEvent.click(screen.getByRole("button", { name: /Add .* to my profile|Confirm/ }));
    await waitFor(() => {
      expect(onDone).toHaveBeenCalledWith("confirmed");
    });
    expect(server.confirms).toEqual([
      {
        profile_revision: 4,
        personal: { headline: "Data Analyst" },
        skills: [{ item_id: "s1", name: "SQL", proficiency: "" }],
      },
      { profile_revision: 6, skills: [{ item_id: "s1", name: "SQL", proficiency: "" }] },
    ]);
  });
});
