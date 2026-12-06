import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import type { CvPreview, CvSnapshot, CvVersion } from "./documents-api";

const snapshot: CvSnapshot = {
  full_name: "Ada Example",
  headline: "Junior Analyst",
  city: "Abu Dhabi",
  country: "AE",
  country_name: "United Arab Emirates",
  summary: "Careful with numbers.",
  experience: [
    {
      title: "Analyst Intern",
      company: "Example Ltd",
      location: "",
      start_month: "2024-01",
      end_month: null,
      is_current: true,
      description: "",
    },
  ],
  education: [],
  skills: [{ name: "Excel", proficiency: "advanced" }],
  languages: [],
  certifications: [],
};

const server = vi.hoisted(() => ({
  preview: null as CvPreview | null,
  /** When set, preview requests wait on this promise (a reload still in flight). */
  previewGate: null as Promise<void> | null,
  /** Preview requests to fail before one succeeds (a refresh that errors). */
  previewFailures: 0,
  versions: [] as CvVersion[],
  generateError: null as Error | null,
  generated: [] as string[],
  revisions: [] as number[],
  downloads: [] as string[],
}));

vi.mock("./documents-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./documents-api")>();
  return {
    ...actual,
    versionsApi: {
      preview: () => {
        if (server.previewFailures > 0) {
          server.previewFailures -= 1;
          return Promise.reject(
            new ApiError(503, { code: "service_unavailable", message: "Preview unavailable." }),
          );
        }
        return server.previewGate
          ? server.previewGate.then(() => server.preview)
          : Promise.resolve(server.preview);
      },
      list: () => Promise.resolve({ versions: server.versions }),
      generate: (format: "pdf" | "docx", profileRevision: number) => {
        server.revisions.push(profileRevision);
        if (server.generateError) {
          const failure = server.generateError;
          server.generateError = null;
          return Promise.reject(failure);
        }
        server.generated.push(format);
        const version: CvVersion = {
          id: `v${String(server.versions.length + 1)}`,
          number: server.versions.length + 1,
          format,
          template_version: "basic-v1",
          profile_revision: 4,
          size: 30000,
          sha256: "0".repeat(64),
          created_at: "2026-01-02T00:00:00Z",
        };
        server.versions = [version, ...server.versions];
        return Promise.resolve(version);
      },
      downloadUrl: (id: string) => {
        server.downloads.push(id);
        return Promise.resolve({ url: "https://storage.invalid/x", expires_in: 60 });
      },
    },
  };
});

const { CvVersionsPanel, CvSnapshotView } = await import("./cv-versions");

beforeEach(() => {
  server.preview = {
    profile_revision: 4,
    template_version: "basic-v1",
    snapshot,
    ready: true,
    missing: [],
  };
  server.versions = [
    {
      id: "old",
      number: 1,
      format: "pdf",
      template_version: "basic-v1",
      profile_revision: 2,
      size: 2048,
      sha256: "1".repeat(64),
      created_at: "2026-01-01T00:00:00Z",
    },
  ];
  server.previewGate = null;
  server.previewFailures = 0;
  server.generateError = null;
  server.generated = [];
  server.revisions = [];
  server.downloads = [];
});

describe("CvVersionsPanel", () => {
  it("keeps generation blocked after a failed preview refresh until a retry succeeds", async () => {
    const { rerender } = render(<CvVersionsPanel profileRevision={4} />);
    expect(await screen.findByRole("button", { name: "Generate PDF" })).toBeEnabled();

    // Save: the profile is now revision 5, and the first refresh of its preview fails.
    server.preview = { ...(server.preview as CvPreview), profile_revision: 5 };
    server.previewFailures = 1;
    rerender(<CvVersionsPanel profileRevision={5} />);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("The CV preview could not be refreshed");
    expect(screen.getByRole("button", { name: "Generate PDF" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Generate Word document" })).toBeDisabled();

    // Retry succeeds: the error clears and generation uses the refreshed revision.
    fireEvent.click(within(alert).getByRole("button", { name: "Retry preview" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Generate PDF" })).toBeEnabled();
    });
    expect(screen.queryByText("The CV preview could not be refreshed")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Generate Word document" })).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Generate Word document" }));
    await waitFor(() => {
      expect(server.revisions).toEqual([5]);
    });
    expect(server.generated).toEqual(["docx"]);
  });

  it("offers a retry when the CVs cannot be loaded at all", async () => {
    server.previewFailures = 1;
    render(<CvVersionsPanel profileRevision={4} />);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Your CVs could not be loaded");
    fireEvent.click(within(alert).getByRole("button", { name: "Retry preview" }));
    expect(await screen.findByRole("button", { name: "Generate PDF" })).toBeEnabled();
  });

  it("waits for the preview of a newly saved profile before generating", async () => {
    const { rerender } = render(<CvVersionsPanel profileRevision={4} />);
    const pdf = await screen.findByRole("button", { name: "Generate PDF" });
    expect(pdf).toBeEnabled();

    // The profile was saved (revision 5); its preview has not arrived yet.
    let release = () => {};
    server.previewGate = new Promise<void>((resolve) => {
      release = resolve;
    });
    server.preview = { ...(server.preview as CvPreview), profile_revision: 5 };
    rerender(<CvVersionsPanel profileRevision={5} />);
    expect(screen.getByRole("button", { name: "Generate PDF" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Generate Word document" })).toBeDisabled();

    release();
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Generate PDF" })).toBeEnabled();
    });
    fireEvent.click(screen.getByRole("button", { name: "Generate PDF" }));
    await waitFor(() => {
      expect(server.revisions).toEqual([5]);
    });
  });

  it("explains what is missing before a CV can be generated", async () => {
    server.preview = {
      profile_revision: 4,
      template_version: "basic-v1",
      snapshot,
      ready: false,
      missing: ["experience_education_or_skills"],
    };
    server.versions = [];
    render(<CvVersionsPanel profileRevision={4} />);
    expect(await screen.findByText("Not enough details yet")).toBeInTheDocument();
    expect(
      screen.getByText(/at least one experience, education or skill entry/),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Generate PDF" })).not.toBeInTheDocument();
  });

  it("generates a new version and keeps the earlier one listed", async () => {
    const onGenerated = vi.fn();
    render(<CvVersionsPanel profileRevision={4} onGenerated={onGenerated} />);
    const list = await screen.findByRole("list", { name: "Generated CVs" });
    expect(within(list).getByText(/From an earlier profile/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Generate PDF" }));
    expect(await screen.findByText("Version 2 (PDF) is ready to download.")).toBeInTheDocument();
    expect(server.generated).toEqual(["pdf"]);
    expect(server.revisions).toEqual([4]);
    expect(onGenerated).toHaveBeenCalledOnce();
    const items = within(screen.getByRole("list", { name: "Generated CVs" })).getAllByRole(
      "listitem",
    );
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringContaining("Up to date"),
      expect.stringContaining("From an earlier profile"),
    ]);
    fireEvent.click(screen.getByRole("button", { name: "Download version 1 (PDF)" }));
    await waitFor(() => {
      expect(server.downloads).toEqual(["old"]);
    });
  });

  it("offers Word when the PDF font cannot draw a value", async () => {
    server.generateError = new ApiError(409, {
      code: "unsupported_characters",
      message: "Some characters cannot be shown in the PDF. Generate a Word document instead.",
    });
    render(<CvVersionsPanel profileRevision={4} />);
    fireEvent.click(await screen.findByRole("button", { name: "Generate PDF" }));
    expect(await screen.findByText(/Generate a Word document instead/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Generate PDF" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Generate Word document" })).toBeEnabled();
  });

  it("shows the newer preview when another device changed the profile", async () => {
    server.generateError = new ApiError(
      409,
      {
        code: "stale_revision",
        message: "Your profile changed on another device. Check the latest details and try again.",
      },
      {
        error: { code: "stale_revision" },
        preview: {
          profile_revision: 5,
          template_version: "basic-v1",
          snapshot: { ...snapshot, headline: "Set on my phone" },
          ready: true,
          missing: [],
        },
      },
    );
    render(<CvVersionsPanel profileRevision={4} />);
    fireEvent.click(await screen.findByRole("button", { name: "Generate PDF" }));
    expect(await screen.findByText(/changed on another device/)).toBeInTheDocument();
    expect(server.generated).toEqual([]);
    expect(screen.getByRole("article", { name: "CV preview" })).toHaveTextContent(
      "Set on my phone",
    );
    // Generating again uses the preview now shown.
    fireEvent.click(screen.getByRole("button", { name: "Generate PDF" }));
    expect(await screen.findByText("Version 2 (PDF) is ready to download.")).toBeInTheDocument();
    expect(server.revisions).toEqual([4, 5]);
  });

  it("previews only the confirmed facts", async () => {
    render(<CvVersionsPanel profileRevision={4} />);
    fireEvent.click(await screen.findByRole("button", { name: "Preview" }));
    const preview = screen.getByRole("article", { name: "CV preview" });
    expect(preview).toHaveTextContent("Ada Example");
    expect(preview).toHaveTextContent("Abu Dhabi, United Arab Emirates");
    expect(preview).toHaveTextContent("Jan 2024 – Present");
    expect(preview).toHaveTextContent("Excel (Advanced)");
  });
});

describe("CvSnapshotView", () => {
  it("omits empty sections", () => {
    render(<CvSnapshotView snapshot={{ ...snapshot, summary: "", skills: [] }} />);
    expect(screen.queryByText("Profile")).not.toBeInTheDocument();
    expect(screen.queryByText("Skills")).not.toBeInTheDocument();
    expect(screen.getByText("Experience")).toBeInTheDocument();
  });
});
