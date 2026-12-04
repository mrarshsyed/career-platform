import { useState } from "react";
import {
  Shield,
  Sparkles,
  Info,
  CheckCircle,
  AlertCircle,
  MinusCircle,
  User,
  Target,
  Briefcase,
  DollarSign,
  BarChart2,
  Star,
  ToggleLeft,
  ToggleRight,
  FileDown,
  RotateCcw,
  PauseCircle,
  Trash2,
  ChevronDown,
  ChevronUp,
  Lock,
  Eye,
  Globe,
  Zap,
  TrendingUp,
  Bell,
  Search,
  MessageSquare,
  Settings,
} from "lucide-react";

const initialPermissions = {
  useProfileMatching: true,
  recommendOpportunities: true,
  automaticallyApply: true,
  analyzeJobDescriptions: true,
  generateMatchExplanations: true,
  monitorMarketChanges: true,
  modifyResumeAutomatically: false,
  shareAssessmentResults: true,
  contactEmployersDirectly: false,
  allowRecruiterDiscovery: true,
  careerRiskMonitoring: true,
  shareSalaryExpectations: false,
};

const permissionConfig = [
  {
    key: "useProfileMatching",
    icon: User,
    label: "Use profile for job matching",
    description: "AI uses your profile to find relevant opportunities",
    sensitive: false,
  },
  {
    key: "recommendOpportunities",
    icon: Search,
    label: "Recommend opportunities",
    description: "AI surfaces matching roles in your feed",
    sensitive: false,
  },
  {
    key: "automaticallyApply",
    icon: Zap,
    label: "Automatically apply",
    description: "AI can submit applications within your criteria",
    sensitive: false,
    link: "Configure →",
  },
  {
    key: "analyzeJobDescriptions",
    icon: Eye,
    label: "Analyze job descriptions",
    description: "AI reads JD to assess your match",
    sensitive: false,
  },
  {
    key: "generateMatchExplanations",
    icon: MessageSquare,
    label: "Generate match explanations",
    description: "AI explains why roles match or don't",
    sensitive: false,
  },
  {
    key: "monitorMarketChanges",
    icon: TrendingUp,
    label: "Monitor market changes",
    description: "AI tracks skill demand and salary trends",
    sensitive: false,
  },
  {
    key: "modifyResumeAutomatically",
    icon: Settings,
    label: "Modify resume automatically",
    description: "AI cannot change your resume without review",
    sensitive: true,
  },
  {
    key: "shareAssessmentResults",
    icon: BarChart2,
    label: "Share assessment results with employers",
    description: "Verified skills shared with hiring teams",
    sensitive: false,
  },
  {
    key: "contactEmployersDirectly",
    icon: MessageSquare,
    label: "Contact employers directly",
    description: "AI cannot message recruiters on your behalf",
    sensitive: true,
  },
  {
    key: "allowRecruiterDiscovery",
    icon: Globe,
    label: "Allow recruiter discovery",
    description: "Your profile appears in recruiter searches",
    sensitive: false,
  },
  {
    key: "careerRiskMonitoring",
    icon: Bell,
    label: "Career risk monitoring",
    description: "AI monitors skill obsolescence signals",
    sensitive: false,
  },
  {
    key: "shareSalaryExpectations",
    icon: DollarSign,
    label: "Share salary expectations",
    description: "AI will not share your salary target with employers",
    sensitive: true,
  },
];

const knowledgeCards = [
  {
    icon: User,
    label: "Career Profile",
    status: "complete",
    description: "Name, contact, 7 years experience, 12 skills",
    ctaLabel: "Edit",
  },
  {
    icon: Target,
    label: "Career Goals",
    status: "complete",
    description: "Targeting Staff Engineer, AED 40K+, Dubai/Remote",
    ctaLabel: "Edit",
  },
  {
    icon: Briefcase,
    label: "Work Preferences",
    status: "complete",
    description: "Hybrid/Remote, Full-time, Tech industry",
    ctaLabel: "Edit",
  },
  {
    icon: DollarSign,
    label: "Salary Expectations",
    status: "partial",
    description: "Target range set, bonus preference missing",
    ctaLabel: "Complete",
  },
  {
    icon: BarChart2,
    label: "Assessment Results",
    status: "partial",
    description: "TypeScript: 92nd pct, System Design: 88%. AWS: not taken",
    ctaLabel: "Take Assessment",
  },
  {
    icon: Star,
    label: "Career Evidence",
    status: "partial",
    description: "5 achievements logged. AI recommends 3 more.",
    ctaLabel: "Add Evidence",
  },
];

const recentDecisions = [
  {
    id: "d1",
    icon: Zap,
    action: "Applied to Staff Engineer at Linear",
    timestamp: "2 hours ago",
    explanation:
      "94% match, all hard requirements met, salary AED 42K above your AED 30K minimum",
  },
  {
    id: "d2",
    icon: MinusCircle,
    action: "Skipped Data Analyst at Aramco",
    timestamp: "8 hours ago",
    explanation: "Salary AED 18K below your AED 30K minimum threshold",
  },
  {
    id: "d3",
    icon: Star,
    action: "Recommended Principal PM at Figma",
    timestamp: "Yesterday",
    explanation:
      "89% match with strong career growth signal. Requested your approval before applying.",
  },
  {
    id: "d4",
    icon: TrendingUp,
    action: "Updated Career Strength to 76/100",
    timestamp: "2 days ago",
    explanation:
      "System Design assessment completed (88%). Score weighted into Career Strength.",
  },
  {
    id: "d5",
    icon: AlertCircle,
    action: "Added AWS to skill gaps",
    timestamp: "3 days ago",
    explanation:
      "AWS appeared in 47 of your matched opportunities as a required or preferred skill.",
  },
];

function StatusBadge({ status }: { status: string }) {
  if (status === "complete") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-success-100 text-success-600 text-xs font-medium">
        <CheckCircle className="w-3 h-3" />
        Complete
      </span>
    );
  }
  if (status === "partial") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-warning-100 text-warning-600 text-xs font-medium">
        <AlertCircle className="w-3 h-3" />
        Partial
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-500 text-xs font-medium">
      <MinusCircle className="w-3 h-3" />
      Not shared
    </span>
  );
}

function Toggle({
  on,
  onToggle,
}: {
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      onClick={onToggle}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 ${
        on ? "bg-primary-500" : "bg-neutral-300"
      }`}
      aria-pressed={on}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
          on ? "translate-x-6" : "translate-x-1"
        }`}
      />
    </button>
  );
}

export function CandidateAITrustCenter() {
  const [permissions, setPermissions] = useState(initialPermissions);
  const [expandedDecision, setExpandedDecision] = useState(null as string | null);

  function togglePermission(key: string) {
    setPermissions((prev) => ({
      ...prev,
      [key]: !prev[key as keyof typeof prev],
    }));
  }

  function toggleDecision(id: string) {
    setExpandedDecision((prev) => (prev === id ? null : id));
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="text-center mb-2">
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-2xl bg-primary-100 flex items-center justify-center">
            <Shield className="w-6 h-6 text-primary-600" />
          </div>
          <div className="w-12 h-12 rounded-2xl bg-ai-100 flex items-center justify-center">
            <Sparkles className="w-6 h-6 text-ai-600" />
          </div>
        </div>
        <h1 className="text-3xl font-bold text-neutral-900 mb-2">
          AI Control Center
        </h1>
        <p className="text-neutral-500 text-base mb-6">
          Complete transparency into what your AI Career Agent knows and can do
        </p>
        <div className="flex items-center justify-center gap-3 flex-wrap">
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-50 border border-primary-200 text-primary-700 text-sm font-medium">
            <Lock className="w-3.5 h-3.5" />
            End-to-End Encrypted
          </span>
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-success-50 border border-success-100 text-success-600 text-sm font-medium">
            <CheckCircle className="w-3.5 h-3.5" />
            You Control Everything
          </span>
          <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-neutral-100 border border-neutral-200 text-neutral-600 text-sm font-medium">
            <Shield className="w-3.5 h-3.5" />
            GDPR Compliant
          </span>
        </div>
      </div>

      {/* Section 1: What AI Knows */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 mt-6">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-neutral-900">
              What AI Knows About You
            </h2>
            <Info className="w-4 h-4 text-neutral-400" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {knowledgeCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="bg-neutral-50 rounded-xl p-4 flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-white border border-neutral-200 flex items-center justify-center flex-shrink-0">
                      <Icon className="w-4 h-4 text-neutral-600" />
                    </div>
                    <span className="text-sm font-medium text-neutral-800">
                      {card.label}
                    </span>
                  </div>
                  <StatusBadge status={card.status} />
                </div>
                <p className="text-xs text-neutral-500 leading-relaxed">
                  {card.description}
                </p>
                <div className="pt-1">
                  <button className="text-xs font-medium text-primary-600 hover:text-primary-700 underline underline-offset-2">
                    {card.ctaLabel === "Edit"
                      ? "✏ Correct AI"
                      : card.ctaLabel === "Complete"
                      ? "Complete →"
                      : card.ctaLabel === "Take Assessment"
                      ? "Take Assessment →"
                      : "Add Evidence →"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-5 bg-warning-50 border border-warning-200 rounded-xl p-4 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-warning-500 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-medium text-warning-600 mb-1">
              Something seem wrong?
            </p>
            <p className="text-sm text-warning-500 mb-3">
              If AI has inferred something incorrect about your profile, you can
              correct it. AI inferences are marked with a{" "}
              <span className="font-semibold">(AI)</span> badge.
            </p>
            <button className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-warning-500 text-white text-sm font-medium hover:bg-warning-600 transition-colors">
              Review AI Inferences
            </button>
          </div>
        </div>
      </div>

      {/* Section 2: AI Permissions */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 mt-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">
              What AI Can Do
            </h2>
            <p className="text-sm text-neutral-500 mt-0.5">
              Toggle permissions to control AI behaviour
            </p>
          </div>
          <button className="text-sm text-primary-600 font-medium hover:text-primary-700">
            Manage Permissions
          </button>
        </div>

        <div className="divide-y divide-neutral-100">
          {permissionConfig.map((perm) => {
            const Icon = perm.icon;
            const isOn = permissions[perm.key as keyof typeof permissions];
            return (
              <div
                key={perm.key}
                className="flex items-center gap-4 py-3 first:pt-0 last:pb-0"
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                    isOn
                      ? "bg-primary-50 text-primary-600"
                      : "bg-neutral-100 text-neutral-400"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-neutral-800">
                      {perm.label}
                    </span>
                    {perm.sensitive && (
                      <span className="inline-block px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs font-medium">
                        Sensitive
                      </span>
                    )}
                    {perm.link && (
                      <button className="text-xs text-primary-500 hover:text-primary-700 font-medium">
                        {perm.link}
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    {perm.description}
                  </p>
                </div>
                <Toggle
                  on={isOn}
                  onToggle={() => togglePermission(perm.key)}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Section 3: Recent AI Decisions */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 mt-6">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-neutral-900">
            Recent AI Decisions
          </h2>
          <p className="text-sm text-neutral-400 mt-0.5">
            Why did AI do this?
          </p>
        </div>

        <div className="divide-y divide-neutral-100">
          {recentDecisions.map((decision) => {
            const Icon = decision.icon;
            const isExpanded = expandedDecision === decision.id;
            return (
              <div key={decision.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-neutral-100 flex items-center justify-center flex-shrink-0">
                    <Icon className="w-4 h-4 text-neutral-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-neutral-800">
                      {decision.action}
                    </p>
                    <p className="text-xs text-neutral-400">{decision.timestamp}</p>
                  </div>
                  <button
                    onClick={() => toggleDecision(decision.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-neutral-200 text-xs font-medium text-neutral-600 hover:bg-neutral-50 transition-colors flex-shrink-0"
                  >
                    Why?
                    {isExpanded ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                  </button>
                </div>
                {isExpanded && (
                  <div className="mt-3 ml-11 bg-ai-50 border border-ai-200 rounded-lg p-3">
                    <div className="flex items-start gap-2">
                      <Sparkles className="w-4 h-4 text-ai-500 flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-ai-700 leading-relaxed">
                        {decision.explanation}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Section 4: Data Controls */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 mt-6">
        <div className="mb-5">
          <h2 className="text-lg font-semibold text-neutral-900">
            Data & Privacy Controls
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Download My Data */}
          <div className="border border-neutral-200 rounded-xl p-5 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center">
              <FileDown className="w-5 h-5 text-primary-600" />
            </div>
            <div>
              <p className="text-sm font-semibold text-neutral-800">
                Download My Data
              </p>
              <p className="text-xs text-neutral-500 mt-1">
                Export everything AI knows about you
              </p>
            </div>
            <button className="mt-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-primary-500 text-white text-sm font-medium hover:bg-primary-600 transition-colors">
              <FileDown className="w-4 h-4" />
              Download
            </button>
          </div>

          {/* Reset AI Memory */}
          <div className="border border-neutral-200 rounded-xl p-5 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-xl bg-error-50 flex items-center justify-center">
              <RotateCcw className="w-5 h-5 text-error-500" />
            </div>
            <div>
              <p className="text-sm font-semibold text-neutral-800">
                Reset AI Memory
              </p>
              <p className="text-xs text-neutral-500 mt-1">
                Clear AI inferences and start fresh
              </p>
            </div>
            <button className="mt-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-error-500 text-error-500 text-sm font-medium hover:bg-error-50 transition-colors">
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
          </div>

          {/* Pause All AI */}
          <div className="border border-neutral-200 rounded-xl p-5 flex flex-col gap-3">
            <div className="w-10 h-10 rounded-xl bg-warning-50 flex items-center justify-center">
              <PauseCircle className="w-5 h-5 text-warning-500" />
            </div>
            <div>
              <p className="text-sm font-semibold text-neutral-800">
                Pause All AI
              </p>
              <p className="text-xs text-neutral-500 mt-1">
                Temporarily suspend all AI activity
              </p>
            </div>
            <button className="mt-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-warning-500 text-warning-600 text-sm font-medium hover:bg-warning-50 transition-colors">
              <PauseCircle className="w-4 h-4" />
              Pause
            </button>
          </div>

          {/* Delete Account */}
          <div className="border border-error-100 rounded-xl p-5 flex flex-col gap-3 bg-error-50">
            <div className="w-10 h-10 rounded-xl bg-error-100 flex items-center justify-center">
              <Trash2 className="w-5 h-5 text-error-500" />
            </div>
            <div>
              <p className="text-sm font-semibold text-neutral-800">
                Delete Account
              </p>
              <p className="text-xs text-neutral-500 mt-1">
                Permanently remove all data
              </p>
            </div>
            <button className="mt-auto inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-error-500 text-white text-sm font-medium hover:bg-error-600 transition-colors">
              <Trash2 className="w-4 h-4" />
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
