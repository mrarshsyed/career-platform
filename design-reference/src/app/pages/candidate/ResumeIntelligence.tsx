import { useState } from "react";
import {
  FileText,
  Sparkles,
  Upload,
  Download,
  Plus,
  AlertTriangle,
  CheckCircle,
  Star,
  RefreshCw,
} from "lucide-react";

type VersionId = "general" | "pm-focused" | "leadership";

interface ResumeVersion {
  id: VersionId;
  name: string;
  description: string;
  score: number;
}

const RESUME_VERSIONS: ResumeVersion[] = [
  {
    id: "general",
    name: "General — v2.1",
    description: "Optimized for Senior Engineer roles",
    score: 74,
  },
  {
    id: "pm-focused",
    name: "PM-Focused — v1.3",
    description: "Optimized for Product Manager roles",
    score: 81,
  },
  {
    id: "leadership",
    name: "Leadership — v1.0",
    description: "Optimized for Engineering Manager roles",
    score: 69,
  },
];

interface QualityDimension {
  label: string;
  value: number;
  warning?: string;
}

const QUALITY_DIMENSIONS: QualityDimension[] = [
  { label: "Clarity", value: 82 },
  { label: "Achievement Strength", value: 68, warning: "Needs improvement" },
  { label: "Skill Coverage", value: 78 },
  { label: "ATS Readability", value: 91 },
  { label: "Role Alignment", value: 71, warning: "Consider optimizing" },
];

const AI_SUGGESTIONS = [
  "Quantify 3 more achievements with metrics",
  "Add missing keywords: AWS, Kubernetes, GraphQL",
  "Strengthen leadership section with team size and impact",
];

function scoreColor(score: number): string {
  if (score >= 80) return "text-success-600";
  if (score >= 70) return "text-primary-600";
  return "text-warning-600";
}

function scoreBarColor(value: number): string {
  if (value >= 80) return "bg-success-500";
  if (value >= 70) return "bg-primary-500";
  return "bg-warning-500";
}

function QualityBar({ dimension }: { dimension: QualityDimension }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center gap-2">
          <span className="text-neutral-700">{dimension.label}</span>
          {dimension.warning && (
            <span className="flex items-center gap-1 text-xs text-warning-600 font-medium">
              <AlertTriangle className="w-3 h-3" />
              {dimension.warning}
            </span>
          )}
        </div>
        <span
          className={`font-semibold text-sm ${scoreColor(dimension.value)}`}
        >
          {dimension.value}%
        </span>
      </div>
      <div className="h-2 bg-neutral-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${scoreBarColor(dimension.value)}`}
          style={{ width: `${dimension.value}%` }}
        />
      </div>
    </div>
  );
}

function VersionCard({
  version,
  isActive,
  onSetActive,
}: {
  version: ResumeVersion;
  isActive: boolean;
  onSetActive: () => void;
}) {
  return (
    <div
      className={`bg-white rounded-2xl border p-5 space-y-4 transition-shadow hover:shadow-sm ${
        isActive ? "border-primary-300 ring-2 ring-primary-100" : "border-neutral-200"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold text-neutral-900 text-sm">{version.name}</h3>
            {isActive && (
              <span className="px-2 py-0.5 bg-primary-100 text-primary-700 text-xs font-semibold rounded-full">
                Current
              </span>
            )}
          </div>
          <p className="text-xs text-neutral-500 mt-1">{version.description}</p>
        </div>
        <div className="flex flex-col items-end">
          <span className={`text-xl font-extrabold ${scoreColor(version.score)}`}>
            {version.score}
          </span>
          <span className="text-xs text-neutral-400">/ 100</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={onSetActive}
          disabled={isActive}
          className={`flex-1 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
            isActive
              ? "border-primary-200 bg-primary-50 text-primary-500 cursor-default"
              : "border-neutral-200 text-neutral-600 hover:bg-neutral-50"
          }`}
        >
          {isActive ? "Active" : "Set Active"}
        </button>
        <button className="flex-1 py-1.5 text-xs font-semibold rounded-lg border border-neutral-200 text-neutral-600 hover:bg-neutral-50 transition-colors flex items-center justify-center gap-1">
          <Download className="w-3.5 h-3.5" />
          Download
        </button>
      </div>
    </div>
  );
}

export function CandidateResumeIntelligence() {
  const [activeVersion, setActiveVersion] = useState<VersionId>("general");
  const [optimizeInput, setOptimizeInput] = useState("");

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <FileText className="w-7 h-7 text-primary-600 flex-shrink-0" />
          <h1 className="text-2xl font-bold text-neutral-900">Resume Intelligence</h1>
          <span className="px-3 py-1 bg-primary-100 text-primary-700 text-sm font-semibold rounded-full whitespace-nowrap">
            Resume Quality: 74/100
          </span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button className="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold rounded-xl transition-colors">
            Optimize for a Job
          </button>
          <button className="px-4 py-2 border border-neutral-300 hover:bg-neutral-50 text-neutral-700 text-sm font-semibold rounded-xl transition-colors flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            Generate from Profile
          </button>
          <button className="px-4 py-2 hover:bg-neutral-50 text-neutral-600 text-sm font-semibold rounded-xl transition-colors flex items-center gap-1.5">
            <Upload className="w-4 h-4" />
            Upload New
          </button>
        </div>
      </div>

      {/* Current Resume Card */}
      <div className="bg-white rounded-2xl border border-neutral-200 p-6 space-y-6">
        {/* File info */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-primary-50 rounded-xl">
              <FileText className="w-6 h-6 text-primary-600" />
            </div>
            <div>
              <p className="font-semibold text-neutral-900 text-sm">
                Sarah_Chen_Resume_2024.pdf
              </p>
              <div className="flex items-center gap-2 text-xs text-neutral-500 mt-0.5">
                <span>Updated Aug 15, 2024</span>
                <span className="text-neutral-300">·</span>
                <span>284 KB</span>
              </div>
            </div>
          </div>
          <button className="flex items-center gap-1.5 px-3 py-1.5 border border-neutral-200 hover:bg-neutral-50 text-neutral-600 text-xs font-medium rounded-lg transition-colors">
            <RefreshCw className="w-3.5 h-3.5" />
            Replace
          </button>
        </div>

        {/* AI Quality Analysis */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-ai-600" />
            <h3 className="font-semibold text-neutral-900 text-sm">AI Quality Analysis</h3>
          </div>
          <div className="space-y-3">
            {QUALITY_DIMENSIONS.map((dim) => (
              <QualityBar key={dim.label} dimension={dim} />
            ))}
          </div>
        </div>

        {/* AI Suggestions */}
        <div className="bg-warning-50 border border-warning-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-warning-600" />
            <h4 className="font-semibold text-warning-900 text-sm">AI Suggestions</h4>
          </div>
          <ul className="space-y-2">
            {AI_SUGGESTIONS.map((suggestion, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-warning-800">
                <span className="flex-shrink-0 w-5 h-5 rounded-full bg-warning-200 text-warning-800 text-xs font-bold flex items-center justify-center mt-0.5">
                  {i + 1}
                </span>
                {suggestion}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Resume Versions */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-neutral-900">Resume Versions</h2>
          <span className="text-sm text-neutral-500">{RESUME_VERSIONS.length} versions</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {RESUME_VERSIONS.map((version) => (
            <VersionCard
              key={version.id}
              version={version}
              isActive={activeVersion === version.id}
              onSetActive={() => setActiveVersion(version.id)}
            />
          ))}

          {/* Create New Version card */}
          <button className="bg-white rounded-2xl border-2 border-dashed border-neutral-200 hover:border-primary-300 hover:bg-primary-50/30 p-5 flex flex-col items-center justify-center gap-3 transition-all group min-h-36">
            <div className="p-2.5 bg-neutral-100 group-hover:bg-primary-100 rounded-xl transition-colors">
              <Plus className="w-5 h-5 text-neutral-500 group-hover:text-primary-600 transition-colors" />
            </div>
            <div className="text-center">
              <p className="text-sm font-semibold text-neutral-600 group-hover:text-primary-700 transition-colors">
                Create New Version
              </p>
              <p className="text-xs text-neutral-400 mt-0.5">Tailored for a specific role</p>
            </div>
          </button>
        </div>
      </div>

      {/* Optimize for Job */}
      <div className="bg-ai-50 border border-ai-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-ai-600" />
          <h2 className="text-lg font-bold text-neutral-900">Optimize for a Specific Job</h2>
        </div>

        <p className="text-sm text-neutral-600 leading-relaxed max-w-2xl">
          The AI will align your resume keywords, achievements, and format to this specific
          opportunity.
        </p>

        <div className="space-y-3">
          <textarea
            value={optimizeInput}
            onChange={(e) => setOptimizeInput(e.target.value)}
            rows={4}
            placeholder="Paste job URL or description..."
            className="w-full px-4 py-3 rounded-xl border border-ai-200 bg-white text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-ai-300 focus:border-ai-400 transition resize-none"
          />

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-xs text-neutral-500 flex items-center gap-1.5">
              <CheckCircle className="w-3.5 h-3.5 text-success-500 flex-shrink-0" />
              You will review all changes before saving.
            </p>
            <button
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                optimizeInput.trim()
                  ? "bg-primary-600 hover:bg-primary-700 text-white"
                  : "bg-primary-200 text-primary-400 cursor-not-allowed"
              }`}
              disabled={!optimizeInput.trim()}
            >
              <Sparkles className="w-4 h-4" />
              Optimize Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
