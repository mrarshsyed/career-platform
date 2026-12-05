import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Onboarding, Profile, Strength } from "./api";

const strength: Strength = {
  version: "profile-strength-v1",
  score: 14,
  required: [
    { key: "full_name", met: true, step: "personal" },
    { key: "location", met: false, step: "personal" },
    { key: "career_stage", met: false, step: "personal" },
    { key: "skills", met: false, step: "skills" },
    { key: "cv", met: false, step: "review" },
  ],
  recommended: [{ key: "summary", met: false, step: "personal" }],
  missing_required: ["location", "career_stage", "skills", "cv"],
  blocking: ["location", "career_stage", "skills"],
};

function makeProfile(): Profile {
  return {
    id: "p1",
    revision: 1,
    full_name: "Ada Example",
    headline: "",
    city: "",
    country: "",
    phone: "",
    career_stage: "",
    summary: "",
    job_search_status: "",
    desired_roles: [],
    preferred_locations: [],
    work_arrangements: [],
    employment_types: [],
    salary_min: null,
    salary_currency: "",
    salary_period: "",
    notice_period: "",
    willing_to_relocate: null,
    career_direction: "",
    target_role: "",
    experience: [],
    education: [],
    skills: [],
    languages: [],
    certifications: [],
    updated_at: "2026-01-01T00:00:00Z",
    strength,
  };
}

const server = vi.hoisted(() => ({
  onboarding: null as unknown as Onboarding,
  profile: null as unknown as Profile,
  saves: [] as unknown[],
  patches: [] as unknown[],
  search: "",
  push: vi.fn(),
  documents: [] as unknown[],
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: server.push }),
  useSearchParams: () => new URLSearchParams(server.search),
}));

vi.mock("./documents-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./documents-api")>();
  return {
    ...actual,
    documentsApi: {
      ...actual.documentsApi,
      list: () => Promise.resolve({ documents: server.documents }),
    },
  };
});

vi.mock("./api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./api")>();
  const { ApiError } = await import("@/lib/api/client");
  const steps = (path: string | null) =>
    path === "manual"
      ? [
          "choose_path",
          "personal",
          "experience",
          "education",
          "skills",
          "languages",
          "preferences",
          "direction",
          "review",
        ]
      : path === "cv"
        ? ["choose_path", "upload", "review_extraction", "personal"]
        : ["choose_path"];
  return {
    ...actual,
    candidateApi: {
      onboarding: () => Promise.resolve(server.onboarding),
      profile: () => Promise.resolve(server.profile),
      options: () =>
        Promise.resolve({
          countries: [{ code: "AE", name: "United Arab Emirates" }],
          currencies: [{ code: "AED", name: "UAE Dirham" }],
        }),
      saveProgress: (body: {
        path?: "cv" | "manual";
        current_step: string;
        completed_step?: string;
      }) => {
        const path = body.path ?? server.onboarding.path;
        // As the backend: both steps must exist on the (new) path.
        const allowed = steps(path);
        if (
          !allowed.includes(body.current_step) ||
          (body.completed_step && !allowed.includes(body.completed_step))
        ) {
          return Promise.reject(
            new ApiError(400, {
              code: "invalid_step",
              message: "That step is not available. Reload the page.",
            }),
          );
        }
        server.saves.push(body);
        server.onboarding = {
          ...server.onboarding,
          path,
          state:
            server.onboarding.state === "not_started" && path
              ? "in_progress"
              : server.onboarding.state,
          current_step: body.current_step,
          steps: steps(path),
          completed_steps: body.completed_step
            ? [...server.onboarding.completed_steps, body.completed_step]
            : server.onboarding.completed_steps,
        };
        return Promise.resolve(server.onboarding);
      },
      updateProfile: (revision: number, values: Partial<Profile>) => {
        server.patches.push({ revision, ...values });
        server.profile = { ...server.profile, ...values, revision: revision + 1 };
        return Promise.resolve(server.profile);
      },
      complete: () => Promise.resolve({ ...server.onboarding, state: "completed" as const }),
    },
  };
});

const { OnboardingWizard } = await import("./onboarding-wizard");
const { GettingStartedPanel } = await import("./getting-started-panel");

beforeEach(() => {
  server.profile = makeProfile();
  server.onboarding = {
    state: "not_started",
    path: null,
    current_step: "choose_path",
    completed_steps: [],
    steps: ["choose_path"],
    started_at: null,
    completed_at: null,
    strength,
  };
  server.saves = [];
  server.patches = [];
  server.search = "";
  server.push.mockReset();
  server.documents = [];
});

describe("OnboardingWizard", () => {
  it("switches from a blocked CV upload to manual entry without losing progress", async () => {
    server.onboarding = {
      ...server.onboarding,
      state: "in_progress",
      path: "cv",
      current_step: "upload",
      completed_steps: ["choose_path"],
      steps: ["choose_path", "upload", "review_extraction", "personal"],
    };
    server.documents = [
      {
        id: "d1",
        original_name: "cv.pdf",
        content_type: "application/pdf",
        size: 10,
        created_at: "2026-01-01T00:00:00Z",
        scan_state: "infected",
        extraction: null,
        draft: null,
      },
    ];
    render(<OnboardingWizard />);
    expect(
      await screen.findByText("This file did not pass the security check"),
    ).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Enter details manually" }));
      await Promise.resolve();
    });
    expect(await screen.findByRole("heading", { name: "Personal details" })).toBeInTheDocument();
    expect(server.saves).toEqual([{ current_step: "personal", path: "manual" }]);
    expect(screen.queryByText(/not available/)).not.toBeInTheDocument();
  });

  it("saves the chosen path and each step on the server", async () => {
    render(<OnboardingWizard />);
    fireEvent.click(await screen.findByRole("radio", { name: "Enter details yourself" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Continue" }));
      await Promise.resolve();
    });
    expect(await screen.findByRole("heading", { name: "Personal details" })).toBeInTheDocument();
    expect(server.saves[0]).toEqual({
      current_step: "personal",
      path: "manual",
      completed_step: "choose_path",
    });
    expect(screen.getByText("Step 1 of 8")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/City/), { target: { value: "Dubai" } });
    fireEvent.change(screen.getByLabelText(/Country/), { target: { value: "AE" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Save and continue" }));
      await Promise.resolve();
    });
    expect(await screen.findByRole("heading", { name: "Experience" })).toBeInTheDocument();
    // Only the changed fields, with the revision they were based on.
    expect(server.patches).toEqual([{ revision: 1, city: "Dubai", country: "AE" }]);
    expect(server.saves.at(-1)).toEqual({ current_step: "experience", completed_step: "personal" });
  });

  it("resumes at the saved step with the saved data", async () => {
    server.onboarding = {
      ...server.onboarding,
      state: "in_progress",
      path: "manual",
      current_step: "personal",
    };
    server.profile = { ...makeProfile(), city: "Abu Dhabi" };
    render(<OnboardingWizard />);
    expect(await screen.findByRole("heading", { name: "Personal details" })).toBeInTheDocument();
    expect(screen.getByLabelText(/City/)).toHaveValue("Abu Dhabi");
    const steps = screen.getByRole("navigation", { name: "Onboarding steps" });
    expect(within(steps).getByText("Personal details")).toHaveAttribute("aria-current", "step");
  });

  it("saves and leaves with 'Save and finish later'", async () => {
    server.onboarding = {
      ...server.onboarding,
      state: "in_progress",
      path: "manual",
      current_step: "direction",
    };
    render(<OnboardingWizard />);
    fireEvent.click(await screen.findByRole("radio", { name: "Move into leadership" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Save and finish later" }));
      await Promise.resolve();
    });
    await waitFor(() => {
      expect(server.push).toHaveBeenCalledWith("/career");
    });
    expect(server.patches).toEqual([{ revision: 1, career_direction: "leadership" }]);
  });

  it("opens the step named in the link and saves it", async () => {
    server.onboarding = {
      ...server.onboarding,
      state: "in_progress",
      path: "manual",
      current_step: "personal",
    };
    server.search = "step=skills";
    render(<OnboardingWizard />);
    expect(await screen.findByRole("heading", { name: "Skills" })).toBeInTheDocument();
    await waitFor(() => {
      expect(server.saves).toEqual([{ current_step: "skills" }]);
    });
  });
});

describe("GettingStartedPanel", () => {
  it.each([
    ["not_started", "Start setting up", "/career/onboarding"],
    ["in_progress", "Continue", "/career/onboarding"],
    ["completed", "Review your profile", "/career/profile"],
  ] as const)(
    "is shown in the %s state with strength and missing fields",
    async (state, action, href) => {
      server.onboarding = { ...server.onboarding, state };
      render(<GettingStartedPanel />);
      expect(await screen.findByRole("link", { name: action })).toHaveAttribute("href", href);
      expect(screen.getByRole("progressbar", { name: "Profile strength" })).toHaveAttribute(
        "aria-valuetext",
        "14 out of 100",
      );
      const needed = screen.getByRole("list", { name: "Needed to complete" });
      expect(
        within(needed)
          .getAllByRole("listitem")
          .map((li) => li.textContent),
      ).toEqual([
        "City and country",
        "Career stage",
        "At least one skill",
        "A CV (upload one, or generate one from your profile)",
      ]);
    },
  );
});
