import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Profile } from "./api";

/** Onboarding and profile Figma parity: shared controls keep their behaviour. */

const added = vi.hoisted(() => [] as Record<string, unknown>[]);

vi.mock("./api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./api")>();
  return {
    ...actual,
    candidateApi: {
      ...actual.candidateApi,
      addEntry: (_section: string, values: Record<string, unknown>) => {
        added.push(values);
        return Promise.resolve({ entry: {}, revision: 2, strength: {} });
      },
    },
  };
});

const { SectionEditor } = await import("./section-editor");
const { OptionCard } = await import("./option-card");
const { ProfileChecklist } = await import("./profile-overview");

const role = {
  id: "r1",
  source: "cv",
  title: "Data Analyst",
  company: "Example Ltd",
  location: "",
  start_month: "2021-03",
  end_month: null,
  is_current: true,
  description: "",
};

describe("SectionEditor", () => {
  it("shows the add form when the section is empty", () => {
    render(<SectionEditor section="experience" entries={[]} onChanged={() => Promise.resolve()} />);
    expect(screen.getByRole("form", { name: "Add a role" })).toBeInTheDocument();
  });

  it("folds the add form behind a button once entries exist, and returns focus", async () => {
    render(
      <SectionEditor section="experience" entries={[role]} onChanged={() => Promise.resolve()} />,
    );
    expect(screen.getByText("Data Analyst · Example Ltd")).toBeInTheDocument();
    expect(screen.getByText("From your CV, confirmed by you")).toBeInTheDocument();
    expect(screen.queryByRole("form", { name: "Add a role" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Add another role" }));
    const form = screen.getByRole("form", { name: "Add a role" });
    expect(within(form).getByLabelText(/Job title/)).toHaveFocus();

    fireEvent.click(within(form).getByRole("button", { name: "Cancel" }));
    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Add another role" })).toHaveFocus();
    });
  });

  it("keeps edit and remove names that identify the entry", () => {
    render(
      <SectionEditor section="experience" entries={[role]} onChanged={() => Promise.resolve()} />,
    );
    expect(
      screen.getByRole("button", { name: "Edit Data Analyst · Example Ltd" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Remove Data Analyst · Example Ltd" }),
    ).toBeInTheDocument();
  });

  it("titles the section with a heading on the profile page", () => {
    render(
      <SectionEditor
        section="skills"
        entries={[]}
        onChanged={() => Promise.resolve()}
        showHeading
      />,
    );
    expect(screen.getByRole("region", { name: "Skills" })).toHaveAttribute("id", "profile-skills");
    expect(screen.getByRole("heading", { level: 2, name: "Skills" })).toBeInTheDocument();
  });
});

describe("OptionCard", () => {
  it("is a radio named by its label and described by its description", () => {
    render(
      <fieldset>
        <OptionCard
          name="path"
          value="manual"
          icon="pencil"
          label="Enter details yourself"
          description="Fill in your profile step by step."
        />
      </fieldset>,
    );
    const radio = screen.getByRole("radio", { name: "Enter details yourself" });
    expect(radio).toHaveAccessibleDescription("Fill in your profile step by step.");
    fireEvent.click(screen.getByText("Enter details yourself"));
    expect(radio).toBeChecked();
  });
});

describe("ProfileChecklist", () => {
  it("lists saved state per item and links missing ones to their section", () => {
    const profile = {
      strength: {
        version: "profile-strength-v1",
        score: 60,
        required: [
          { key: "full_name", met: true, step: "personal" },
          { key: "skills", met: false, step: "skills" },
        ],
        recommended: [{ key: "career_direction", met: false, step: "direction" }],
        missing_required: ["skills"],
        blocking: ["skills"],
      },
    } as unknown as Profile;
    render(<ProfileChecklist profile={profile} />);
    const list = screen.getByRole("list", { name: "Profile checklist" });
    expect(within(list).getByText(/Your full name/)).toHaveTextContent("(done)");
    expect(within(list).getByRole("link", { name: "At least one skill" })).toHaveAttribute(
      "href",
      "#profile-skills",
    );
    expect(within(list).getByRole("link", { name: "Career direction" })).toHaveAttribute(
      "href",
      "#profile-direction",
    );
    expect(screen.getByText(/1 required detail is missing/)).toBeInTheDocument();
  });
});
