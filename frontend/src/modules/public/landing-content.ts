/**
 * Landing page content (reference: design-reference candidate Landing).
 *
 * Copy is adapted from the reference so it describes the planned product
 * honestly: no capability is presented as working, and the reference's
 * statistics ("thousands of professionals"), "no credit card" pricing claim
 * and "Try it now" acquisition cards are omitted because nothing behind them
 * exists yet. See docs/audit-logs/package-1/README.md (intentional deviations).
 */
import type { IconName } from "@/components/icons/icons";

/** Brand gradient pairs from the reference. Palette steps are brand accents. */
export const gradients = {
  primary: "from-primary-500 to-primary-600",
  secondary: "from-secondary-500 to-secondary-600",
  ai: "from-ai-500 to-ai-600",
  mixed: "from-primary-600 to-secondary-500",
  mixedAi: "from-secondary-600 to-ai-500",
  success: "from-success-500 to-success-600",
  warning: "from-warning-500 to-warning-600",
  reverse: "from-secondary-600 to-primary-600",
} as const;

export interface JourneyStep {
  readonly label: string;
  readonly icon: IconName;
  readonly gradient: string;
}

/** Reference "journey flow" under the hero, following the product vision. */
export const journey: readonly JourneyStep[] = [
  { label: "Understand", icon: "brain", gradient: gradients.primary },
  { label: "Guide", icon: "compass", gradient: gradients.secondary },
  { label: "Improve", icon: "trending-up", gradient: gradients.ai },
  { label: "Discover", icon: "target", gradient: gradients.mixed },
  { label: "Apply", icon: "file-text", gradient: gradients.success },
  { label: "Grow", icon: "rocket", gradient: gradients.reverse },
];

export interface Capability {
  readonly title: string;
  readonly description: string;
  readonly icon: IconName;
  readonly gradient: string;
}

export const capabilities: readonly Capability[] = [
  {
    title: "Career intelligence",
    description:
      "Analysis of your experience, strengths and direction, based on the evidence in your own profile.",
    icon: "brain",
    gradient: gradients.primary,
  },
  {
    title: "Explainable job matching",
    description:
      "Genuine published roles matched to your skills and goals, with the reasons for each match.",
    icon: "target",
    gradient: gradients.secondary,
  },
  {
    title: "Skill gap analysis",
    description:
      "See which skills stand between you and the role you want, and what to work on next.",
    icon: "trending-up",
    gradient: gradients.ai,
  },
  {
    title: "Profile strength",
    description: "A clear view of how complete and well evidenced your career profile is.",
    icon: "award",
    gradient: gradients.warning,
  },
  {
    title: "Career agent",
    description:
      "Ask questions and plan your next move with an assistant that works from your profile.",
    icon: "message-square",
    gradient: gradients.success,
  },
  {
    title: "Applications in one place",
    description: "Apply to roles and follow the status of every application you make.",
    icon: "clipboard-list",
    gradient: gradients.mixed,
  },
];

export interface HowStep {
  readonly number: string;
  readonly title: string;
  readonly description: string;
  readonly icon: IconName;
  readonly gradient: string;
}

export const howItWorks: readonly HowStep[] = [
  {
    number: "01",
    title: "Build your profile",
    description:
      "Add your CV or enter your experience yourself. You review everything before it is saved.",
    icon: "upload",
    gradient: gradients.primary,
  },
  {
    number: "02",
    title: "Understand where you stand",
    description: "See your strengths and gaps, with the evidence behind each finding.",
    icon: "brain",
    gradient: gradients.secondary,
  },
  {
    number: "03",
    title: "Discover and grow",
    description:
      "Explore matched opportunities, close skill gaps and track your progress over time.",
    icon: "rocket",
    gradient: gradients.ai,
  },
];
