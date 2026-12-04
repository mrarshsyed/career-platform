import { TrendingUp, Sparkles, BookOpen, Target, Award, Users, BarChart2, CheckCircle, Circle, ChevronRight } from "lucide-react";

const dimensions = [
  {
    label: "Impact & Achievements",
    icon: Award,
    percent: 20,
    description: "Log your first major achievement in this role",
    cta: "Add Achievement",
    color: "bg-primary-500",
    track: "bg-primary-100",
  },
  {
    label: "Skill Advancement",
    icon: BookOpen,
    percent: 45,
    description: "AWS certification in progress. Kubernetes planned.",
    cta: "View Learning Plan",
    color: "bg-ai-500",
    track: "bg-ai-100",
  },
  {
    label: "Leadership Evidence",
    icon: Users,
    percent: 15,
    description: "Start mentoring or leading a small initiative",
    cta: "Log Leadership",
    color: "bg-warning-500",
    track: "bg-warning-100",
  },
  {
    label: "Stakeholder Visibility",
    icon: Target,
    percent: 25,
    description: "Build relationships with senior stakeholders",
    cta: "Add Evidence",
    color: "bg-success-500",
    track: "bg-success-100",
  },
  {
    label: "Performance Track Record",
    icon: BarChart2,
    percent: 60,
    description: "Strong performance in 2 quarters. Keep it up.",
    cta: null,
    color: "bg-primary-600",
    track: "bg-primary-100",
  },
];

const priorityActions = [
  {
    num: 1,
    title: "Log your first role achievement",
    priority: "HIGH",
    priorityColor: "bg-error-100 text-error-600",
    description:
      "AI needs evidence of your contributions to start tracking impact",
    cta: "Add Achievement",
  },
  {
    num: 2,
    title: "Complete AWS Certification",
    priority: "MEDIUM",
    priorityColor: "bg-warning-100 text-warning-600",
    description:
      "Closes a key skill gap for Principal Engineer requirements",
    cta: "View Plan",
  },
  {
    num: 3,
    title: "Volunteer for a cross-team initiative",
    priority: "MEDIUM",
    priorityColor: "bg-warning-100 text-warning-600",
    description:
      "Leadership evidence is the fastest path to promotion readiness",
    cta: "Read Guide",
  },
];

const caseSteps = [
  {
    label: "Log 5 achievements",
    done: 1,
    total: 5,
    complete: false,
  },
  {
    label: "Complete 2 key assessments",
    done: 0,
    total: 2,
    complete: false,
  },
  {
    label: "Demonstrate leadership",
    done: 0,
    total: 1,
    complete: false,
  },
];

const allStepsComplete = caseSteps.every((s) => s.done >= s.total);

function DimensionBar({
  label,
  icon: Icon,
  percent,
  description,
  cta,
  color,
  track,
}: {
  label: string;
  icon: React.ElementType;
  percent: number;
  description: string;
  cta: string | null;
  color: string;
  track: string;
}) {
  return (
    <div className="py-4 first:pt-0 last:pb-0 border-b border-neutral-100 last:border-0">
      <div className="flex items-start gap-3 mb-2">
        <div className="w-8 h-8 rounded-lg bg-neutral-100 flex items-center justify-center flex-shrink-0 mt-0.5">
          <Icon className="w-4 h-4 text-neutral-600" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-sm font-medium text-neutral-800">{label}</span>
            <span className="text-sm font-bold text-neutral-700 flex-shrink-0">
              {percent}%
            </span>
          </div>
          <div className={`w-full h-2 rounded-full ${track} mb-2`}>
            <div
              className={`h-2 rounded-full ${color} transition-all`}
              style={{ width: `${percent}%` }}
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-neutral-500 leading-relaxed">
              {description}
            </p>
            {cta && (
              <button className="text-xs font-semibold text-primary-600 hover:text-primary-700 flex-shrink-0">
                {cta} →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CandidatePromotionReadiness() {
  const overallScore = 34;

  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2 flex-wrap">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-7 h-7 text-primary-600" />
            <h1 className="text-2xl font-bold text-neutral-900">
              Promotion Readiness
            </h1>
          </div>
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-primary-100 text-primary-700 text-xs font-bold tracking-wide">
            BETA
          </span>
        </div>
        <p className="text-neutral-500 text-sm mb-4">
          Track your readiness for the next career level and build your
          promotion case.
        </p>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-neutral-200 bg-neutral-50 text-sm text-neutral-700">
          <span className="font-medium">Senior Staff Engineer at Linear</span>
          <button className="text-neutral-400 hover:text-neutral-600 text-xs underline underline-offset-2">
            Edit
          </button>
        </div>
      </div>

      {/* Readiness Score Card */}
      <div className="bg-gradient-to-br from-primary-600 to-primary-800 rounded-2xl p-6 text-white">
        <div className="flex items-start justify-between gap-4 flex-wrap mb-4">
          <div>
            <div className="flex items-end gap-2 mb-1">
              <span className="text-5xl font-bold">{overallScore}</span>
              <span className="text-2xl font-light text-white text-opacity-60 mb-1">
                / 100
              </span>
              <span className="ml-2 px-3 py-1 rounded-full bg-white bg-opacity-20 text-white text-sm font-semibold mb-1">
                Early Stage
              </span>
            </div>
            <p className="text-white text-opacity-70 text-sm">
              You started this role recently. Keep building your evidence.
            </p>
          </div>
          <div className="text-right">
            <p className="text-white text-opacity-60 text-xs mb-1">
              Current → Target
            </p>
            <p className="text-white font-semibold text-sm">
              Staff Engineer → Principal Engineer
            </p>
            <p className="text-white text-opacity-60 text-xs mt-1">
              Est. 18–24 months to readiness
            </p>
          </div>
        </div>
        <div className="w-full h-3 rounded-full bg-white bg-opacity-20">
          <div
            className="h-3 rounded-full bg-white transition-all"
            style={{ width: `${overallScore}%` }}
          />
        </div>
        <div className="flex justify-between mt-1">
          <span className="text-white text-opacity-50 text-xs">0</span>
          <span className="text-white text-opacity-50 text-xs">100</span>
        </div>
      </div>

      {/* Readiness Breakdown */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 mt-6">
        <h2 className="text-lg font-semibold text-neutral-900 mb-1">
          Readiness Breakdown
        </h2>
        <p className="text-sm text-neutral-400 mb-5">
          Five dimensions that determine your promotion readiness
        </p>
        <div>
          {dimensions.map((dim) => (
            <DimensionBar key={dim.label} {...dim} />
          ))}
        </div>
      </div>

      {/* What To Do Next */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 mt-6">
        <h2 className="text-lg font-semibold text-neutral-900 mb-1">
          What To Do Next
        </h2>
        <p className="text-sm text-neutral-400 mb-5">
          Priority actions to increase your readiness score
        </p>
        <div className="space-y-3">
          {priorityActions.map((action) => (
            <div
              key={action.num}
              className="flex items-start gap-4 p-4 rounded-xl border border-neutral-100 bg-neutral-50 hover:border-neutral-200 transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-neutral-200 flex items-center justify-center flex-shrink-0 text-sm font-bold text-neutral-600">
                {action.num}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1 flex-wrap">
                  <span className="text-sm font-semibold text-neutral-800">
                    {action.title}
                  </span>
                  <span
                    className={`inline-block px-2 py-0.5 rounded-full text-xs font-bold ${action.priorityColor}`}
                  >
                    {action.priority}
                  </span>
                </div>
                <p className="text-xs text-neutral-500 leading-relaxed">
                  {action.description}
                </p>
              </div>
              <button className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-primary-500 text-white text-xs font-semibold hover:bg-primary-600 transition-colors flex-shrink-0">
                {action.cta}
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Promotion Case Builder */}
      <div className="bg-ai-50 border border-ai-200 rounded-2xl p-6 mt-6">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-5 h-5 text-ai-600" />
          <h2 className="text-lg font-semibold text-ai-900">
            Promotion Case Builder
          </h2>
        </div>
        <p className="text-sm text-ai-600 mb-6 leading-relaxed">
          AI will help you build a compelling promotion case using your career
          evidence, achievements, and skill growth.
        </p>

        {/* Pipeline steps */}
        <div className="flex items-start gap-0 mb-6 flex-col sm:flex-row">
          {caseSteps.map((step, i) => {
            const isDone = step.done >= step.total;
            return (
              <div key={step.label} className="flex sm:flex-col items-center flex-1">
                <div className="flex sm:flex-col items-center w-full">
                  {/* Step content */}
                  <div
                    className={`flex-1 rounded-xl p-4 border-2 transition-colors w-full ${
                      isDone
                        ? "border-success-500 bg-success-50"
                        : "border-ai-200 bg-white"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      {isDone ? (
                        <CheckCircle className="w-5 h-5 text-success-500 flex-shrink-0" />
                      ) : (
                        <Circle className="w-5 h-5 text-ai-300 flex-shrink-0" />
                      )}
                      <span
                        className={`text-sm font-semibold ${
                          isDone ? "text-success-700" : "text-ai-800"
                        }`}
                      >
                        {step.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 rounded-full bg-ai-100">
                        <div
                          className="h-1.5 rounded-full bg-ai-500 transition-all"
                          style={{
                            width: `${Math.min(
                              100,
                              (step.done / step.total) * 100
                            )}%`,
                          }}
                        />
                      </div>
                      <span className="text-xs text-ai-500 font-medium flex-shrink-0">
                        {step.done}/{step.total}
                      </span>
                    </div>
                  </div>
                  {/* Connector */}
                  {i < caseSteps.length - 1 && (
                    <div className="hidden sm:block w-6 h-0.5 bg-ai-200 flex-shrink-0 mx-1 mt-6" />
                  )}
                  {i < caseSteps.length - 1 && (
                    <div className="sm:hidden w-0.5 h-4 bg-ai-200 flex-shrink-0 my-1" />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="text-center">
          <p className="text-sm text-ai-500 mb-3">
            When ready, generate your promotion document
          </p>
          <button
            disabled={!allStepsComplete}
            className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold transition-colors ${
              allStepsComplete
                ? "bg-ai-500 text-white hover:bg-ai-600"
                : "bg-neutral-200 text-neutral-400 cursor-not-allowed"
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Generate Promotion Summary
          </button>
          {!allStepsComplete && (
            <p className="text-xs text-ai-400 mt-2">
              Complete all steps above to unlock
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
