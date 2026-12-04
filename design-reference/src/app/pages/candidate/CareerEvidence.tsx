import { useState } from "react";
import {
  Award,
  Sparkles,
  Plus,
  Edit,
  X,
  FileText,
  TrendingUp,
  Star,
  CheckCircle,
  Tag,
} from "lucide-react";

type FilterOption =
  | "All"
  | "Current Role"
  | "Previous Roles"
  | "Certifications"
  | "Awards"
  | "Impact";

const FILTERS: FilterOption[] = [
  "All",
  "Current Role",
  "Previous Roles",
  "Certifications",
  "Awards",
  "Impact",
];

type AchievementType = "Achievement" | "Leadership" | "Certification" | "Award";

interface Achievement {
  id: number;
  type: AchievementType;
  title: string;
  company: string;
  role?: string;
  date: string;
  impact: string;
  skills: string[];
  aiReady: string[];
}

const TYPE_COLORS: Record<AchievementType, string> = {
  Achievement: "bg-primary-100 text-primary-700",
  Leadership: "bg-ai-100 text-ai-700",
  Certification: "bg-success-100 text-success-700",
  Award: "bg-warning-100 text-warning-700",
};

const ACHIEVEMENTS: Achievement[] = [
  {
    id: 1,
    type: "Achievement",
    title: "Led ERP Implementation",
    company: "Noon",
    role: "Senior PM",
    date: "March 2024",
    impact: "Delivered 3 months ahead of schedule, saving AED 2.1M",
    skills: ["Project Management", "Leadership", "SAP"],
    aiReady: ["Resume", "Interview Prep", "STAR Story"],
  },
  {
    id: 2,
    type: "Leadership",
    title: "Managed Team of 18 Engineers",
    company: "Careem",
    role: "Engineering Lead",
    date: "2023",
    impact: "Reduced team attrition by 40% through structured 1:1s",
    skills: ["Team Leadership", "Mentoring"],
    aiReady: ["Resume", "Interview Prep", "STAR Story"],
  },
  {
    id: 3,
    type: "Achievement",
    title: "Increased Platform Revenue by 23%",
    company: "Stripe",
    role: "Senior PM",
    date: "2022",
    impact: "New pricing model drove AED 4.2M incremental revenue",
    skills: ["Product Strategy", "Data Analysis"],
    aiReady: ["Resume", "Interview Prep", "STAR Story"],
  },
  {
    id: 4,
    type: "Certification",
    title: "AWS Solutions Architect Certification",
    company: "",
    date: "Dec 2023",
    impact: "Strengthens 47 opportunities",
    skills: ["AWS", "Cloud Architecture", "DevOps"],
    aiReady: ["Resume", "Interview Prep"],
  },
  {
    id: 5,
    type: "Award",
    title: "Employee of the Year Award",
    company: "Careem",
    date: "2022",
    impact: "Recognized for exceptional cross-functional impact",
    skills: ["Leadership", "Collaboration"],
    aiReady: ["Resume", "STAR Story"],
  },
];

const ACHIEVEMENT_TYPES: AchievementType[] = [
  "Achievement",
  "Leadership",
  "Certification",
  "Award",
];

function TypeBadge({ type }: { type: AchievementType }) {
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${TYPE_COLORS[type]}`}
    >
      {type}
    </span>
  );
}

function AchievementCard({ achievement }: { achievement: Achievement }) {
  return (
    <div className="bg-white rounded-2xl border border-neutral-200 p-5 space-y-4 hover:shadow-sm transition-shadow">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <TypeBadge type={achievement.type} />
        <button className="p-1.5 hover:bg-neutral-100 rounded-lg transition-colors">
          <Edit className="w-4 h-4 text-neutral-400" />
        </button>
      </div>

      {/* Title */}
      <div>
        <h3 className="font-bold text-neutral-900 text-base leading-snug">
          {achievement.title}
        </h3>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1">
          {achievement.company && (
            <span className="text-sm text-neutral-500">{achievement.company}</span>
          )}
          {achievement.role && (
            <>
              <span className="text-neutral-300">·</span>
              <span className="text-sm text-neutral-500">{achievement.role}</span>
            </>
          )}
          <span className="text-neutral-300">·</span>
          <span className="text-sm text-neutral-400">{achievement.date}</span>
        </div>
      </div>

      {/* Impact metric */}
      <div className="flex items-start gap-2 p-3 bg-success-50 border border-success-200 rounded-lg">
        <TrendingUp className="w-4 h-4 text-success-600 flex-shrink-0 mt-0.5" />
        <p className="text-sm font-medium text-success-800 leading-snug">
          {achievement.impact}
        </p>
      </div>

      {/* Skills */}
      <div className="flex flex-wrap gap-1.5">
        {achievement.skills.map((skill) => (
          <span
            key={skill}
            className="px-2 py-0.5 bg-neutral-100 text-neutral-600 rounded-full text-xs font-medium"
          >
            {skill}
          </span>
        ))}
      </div>

      {/* AI Ready tag */}
      <div className="flex items-start gap-2 p-2.5 bg-ai-50 border border-ai-100 rounded-lg">
        <Sparkles className="w-3.5 h-3.5 text-ai-600 flex-shrink-0 mt-0.5" />
        <div className="flex flex-wrap gap-x-1 text-xs text-ai-700">
          <span className="font-medium">AI-ready for:</span>
          {achievement.aiReady.map((item, i) => (
            <span key={item}>
              {item}
              {i < achievement.aiReady.length - 1 && ","}
            </span>
          ))}
        </div>
      </div>

      {/* Action row */}
      <div className="flex items-center gap-2 pt-1 border-t border-neutral-100">
        <button className="flex-1 py-1.5 text-xs font-medium text-neutral-600 hover:bg-neutral-50 rounded-lg transition-colors border border-neutral-200">
          Edit
        </button>
        <button className="flex-1 py-1.5 text-xs font-medium text-ai-700 hover:bg-ai-50 rounded-lg transition-colors border border-ai-200">
          Generate STAR
        </button>
        <button className="flex-1 py-1.5 text-xs font-medium text-primary-700 hover:bg-primary-50 rounded-lg transition-colors border border-primary-200">
          Add to Resume
        </button>
      </div>
    </div>
  );
}

function AddModal({ onClose }: { onClose: () => void }) {
  const [skills, setSkills] = useState<string[]>([]);
  const [skillInput, setSkillInput] = useState("");

  function addSkill() {
    const trimmed = skillInput.trim();
    if (trimmed && !skills.includes(trimmed)) {
      setSkills((prev) => [...prev, trimmed]);
    }
    setSkillInput("");
  }

  function removeSkill(skill: string) {
    setSkills((prev) => prev.filter((s) => s !== skill));
  }

  function handleSkillKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      addSkill();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-neutral-900/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl border border-neutral-200 shadow-xl w-full max-w-lg p-6 space-y-5 max-h-screen overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-neutral-900">Add Achievement</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-neutral-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-neutral-500" />
          </button>
        </div>

        <div className="space-y-4">
          {/* Title */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-neutral-700">Title</label>
            <input
              type="text"
              placeholder="e.g. Led Platform Redesign"
              className="w-full px-3 py-2.5 rounded-lg border border-neutral-200 text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-300 focus:border-primary-400 transition"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Company */}
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-neutral-700">Company</label>
              <input
                type="text"
                placeholder="e.g. Noon"
                className="w-full px-3 py-2.5 rounded-lg border border-neutral-200 text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-300 transition"
              />
            </div>

            {/* Role */}
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-neutral-700">Role</label>
              <input
                type="text"
                placeholder="e.g. Senior PM"
                className="w-full px-3 py-2.5 rounded-lg border border-neutral-200 text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-300 transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Date */}
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-neutral-700">Date</label>
              <input
                type="text"
                placeholder="e.g. March 2024"
                className="w-full px-3 py-2.5 rounded-lg border border-neutral-200 text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-300 transition"
              />
            </div>

            {/* Type */}
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-neutral-700">Type</label>
              <select className="w-full px-3 py-2.5 rounded-lg border border-neutral-200 text-sm text-neutral-700 focus:outline-none focus:ring-2 focus:ring-primary-300 bg-white">
                {ACHIEVEMENT_TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-neutral-700">Description</label>
            <textarea
              rows={3}
              placeholder="Describe what you did and how..."
              className="w-full px-3 py-2.5 rounded-lg border border-neutral-200 text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-300 focus:border-primary-400 transition resize-none"
            />
          </div>

          {/* Impact / Metric */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-neutral-700">
              Impact / Metric
            </label>
            <input
              type="text"
              placeholder="e.g. Saved AED 2.1M, Reduced churn by 15%"
              className="w-full px-3 py-2.5 rounded-lg border border-neutral-200 text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-300 transition"
            />
          </div>

          {/* Skills tag input */}
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-neutral-700">Skills</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={handleSkillKeyDown}
                placeholder="Type a skill and press Enter"
                className="flex-1 px-3 py-2.5 rounded-lg border border-neutral-200 text-sm text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-primary-300 transition"
              />
              <button
                onClick={addSkill}
                type="button"
                className="px-3 py-2 rounded-lg bg-primary-100 hover:bg-primary-200 text-primary-700 transition-colors"
              >
                <Tag className="w-4 h-4" />
              </button>
            </div>
            {skills.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {skills.map((skill) => (
                  <span
                    key={skill}
                    className="flex items-center gap-1 px-2 py-0.5 bg-neutral-100 text-neutral-700 rounded-full text-xs font-medium"
                  >
                    {skill}
                    <button
                      onClick={() => removeSkill(skill)}
                      className="hover:text-error-600 transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Save */}
        <button
          onClick={onClose}
          className="w-full py-3 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm transition-colors"
        >
          Save Achievement
        </button>
      </div>
    </div>
  );
}

export function CandidateCareerEvidence() {
  const [addOpen, setAddOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterOption>("All");

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-bold text-neutral-900">Career Evidence</h1>
            <Award className="w-6 h-6 text-primary-600" />
            <span className="px-2.5 py-0.5 bg-ai-100 text-ai-700 text-xs font-semibold rounded-full">
              AI-Powered
            </span>
          </div>
          <p className="text-neutral-500 text-sm max-w-xl leading-relaxed">
            Record your professional achievements. AI uses your evidence to generate
            resumes, prepare interviews, and build STAR stories.
          </p>
        </div>
        <button
          onClick={() => setAddOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white text-sm font-semibold rounded-xl transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Achievement
        </button>
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <button
            key={filter}
            onClick={() => setActiveFilter(filter)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              activeFilter === filter
                ? "bg-primary-600 text-white"
                : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
            }`}
          >
            {filter}
          </button>
        ))}
      </div>

      {/* Achievement cards grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {ACHIEVEMENTS.map((achievement) => (
          <AchievementCard key={achievement.id} achievement={achievement} />
        ))}
      </div>

      {/* AI Insight strip */}
      <div className="bg-ai-50 border border-ai-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex items-start gap-3 flex-1">
          <Sparkles className="w-5 h-5 text-ai-600 flex-shrink-0 mt-0.5" />
          <p className="text-sm text-ai-800 leading-relaxed">
            Your{" "}
            <span className="font-semibold">5 achievements</span> have generated{" "}
            <span className="font-semibold">12 STAR stories</span> ready for interviews.
            AI has used your evidence to improve{" "}
            <span className="font-semibold">3 resume sections</span>.
          </p>
        </div>
        <button className="flex items-center gap-1.5 px-4 py-2 bg-ai-600 hover:bg-ai-700 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap">
          <CheckCircle className="w-4 h-4" />
          View AI Insights
        </button>
      </div>

      {/* Add Modal */}
      {addOpen && <AddModal onClose={() => setAddOpen(false)} />}
    </div>
  );
}
