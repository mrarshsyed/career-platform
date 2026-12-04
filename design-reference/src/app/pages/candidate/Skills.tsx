import { useState } from 'react';
import {
  Sparkles,
  Shield,
  CheckCircle,
  Plus,
  X,
  Clock,
  Star,
  RotateCcw,
  Award,
} from 'lucide-react';

// ---- Types ----
type Tab = 'My Skills' | 'Assessments' | 'Badges & Verification';
type Filter = 'All' | 'Technical' | 'Soft Skills' | 'DevOps' | 'Leadership';

// ---- Data ----
interface Skill {
  name: string;
  level: string;
  years: number;
  category: Filter;
}

const CONFIRMED_SKILLS: Skill[] = [
  { name: 'Python', level: 'Expert', years: 7, category: 'Technical' },
  { name: 'TypeScript', level: 'Expert', years: 6, category: 'Technical' },
  { name: 'React', level: 'Expert', years: 5, category: 'Technical' },
  { name: 'Node.js', level: 'Advanced', years: 5, category: 'Technical' },
  { name: 'AWS', level: 'Advanced', years: 4, category: 'DevOps' },
  { name: 'PostgreSQL', level: 'Advanced', years: 5, category: 'Technical' },
  { name: 'Docker', level: 'Intermediate', years: 3, category: 'DevOps' },
  { name: 'Kubernetes', level: 'Intermediate', years: 2, category: 'DevOps' },
  { name: 'GraphQL', level: 'Intermediate', years: 3, category: 'Technical' },
  { name: 'REST APIs', level: 'Expert', years: 7, category: 'Technical' },
  { name: 'System Design', level: 'Advanced', years: 4, category: 'Technical' },
  { name: 'Redis', level: 'Intermediate', years: 3, category: 'DevOps' },
  { name: 'CI/CD', level: 'Advanced', years: 4, category: 'DevOps' },
  { name: 'Leadership', level: 'Intermediate', years: 3, category: 'Leadership' },
];

const AI_SUGGESTED = ['Terraform', 'Kafka', 'gRPC', 'Go'];

const levelColor: Record<string, string> = {
  Expert: 'bg-primary-100 text-primary-700',
  Advanced: 'bg-secondary-100 text-secondary-700',
  Intermediate: 'bg-ai-100 text-ai-700',
  Beginner: 'bg-neutral-100 text-neutral-600',
};

interface Assessment {
  name: string;
  type: string;
  duration: number;
  difficulty: string;
  dots: number;
  status: 'available' | 'completed';
  completedDate?: string;
  score?: number;
}

const ASSESSMENTS: Assessment[] = [
  { name: 'TypeScript Advanced', type: 'Technical', duration: 45, difficulty: 'Expert', dots: 4, status: 'available' },
  { name: 'System Design', type: 'Technical', duration: 60, difficulty: 'Advanced', dots: 3, status: 'available' },
  { name: 'Leadership & Communication', type: 'Soft Skills', duration: 30, difficulty: 'Intermediate', dots: 2, status: 'available' },
  { name: 'AWS Cloud Practitioner', type: 'Technical', duration: 40, difficulty: 'Intermediate', dots: 2, status: 'completed', completedDate: 'Jan 12, 2024', score: 88 },
  { name: 'Python Fundamentals', type: 'Technical', duration: 35, difficulty: 'Beginner', dots: 1, status: 'completed', completedDate: 'Dec 15, 2023', score: 94 },
  { name: 'Problem Solving & Reasoning', type: 'Cognitive', duration: 50, difficulty: 'Advanced', dots: 3, status: 'available' },
];

interface Badge {
  name: string;
  verificationLevel: 'Assessment Verified' | 'Self-Declared';
  ring: string;
  date: string;
  canVerify: boolean;
}

const BADGES: Badge[] = [
  { name: 'AWS Solutions Architect', verificationLevel: 'Assessment Verified', ring: 'ring-yellow-400', date: 'Dec 2023', canVerify: false },
  { name: 'Python Expert', verificationLevel: 'Assessment Verified', ring: 'ring-neutral-400', date: 'Dec 2023', canVerify: false },
  { name: 'TypeScript Developer', verificationLevel: 'Self-Declared', ring: 'ring-orange-300', date: 'Jan 2024', canVerify: true },
  { name: 'Advanced English', verificationLevel: 'Self-Declared', ring: 'ring-orange-300', date: 'Jan 2024', canVerify: true },
];

// ---- Sub-components ----

function DifficultyDots({ dots }: { dots: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4].map((d) => (
        <div
          key={d}
          className={`w-2 h-2 rounded-full ${d <= dots ? 'bg-primary-500' : 'bg-neutral-200'}`}
        />
      ))}
    </div>
  );
}

function CategoryBar({ label, count, max }: { label: string; count: number; max: number }) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-neutral-600">{label}</span>
        <span className="font-semibold text-neutral-900">{count}</span>
      </div>
      <div className="h-2 bg-neutral-100 rounded-full overflow-hidden">
        <div className="h-2 bg-primary-500 rounded-full" style={{ width: `${(count / max) * 100}%` }} />
      </div>
    </div>
  );
}

// ---- Tab: My Skills ----

function MySkillsTab() {
  const [activeFilter, setActiveFilter] = useState<Filter>('All');
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState('');
  const [addedSkills, setAddedSkills] = useState<string[]>([]);

  const filters: Filter[] = ['All', 'Technical', 'Soft Skills', 'DevOps', 'Leadership'];

  const filtered =
    activeFilter === 'All'
      ? CONFIRMED_SKILLS
      : CONFIRMED_SKILLS.filter((s) => s.category === activeFilter);

  const handleAddSkill = () => {
    const trimmed = newSkill.trim();
    if (trimmed && !addedSkills.includes(trimmed)) {
      setAddedSkills((prev) => [...prev, trimmed]);
      setNewSkill('');
    }
  };

  const categoryData = [
    { label: 'Engineering', count: 8 },
    { label: 'DevOps', count: 4 },
    { label: 'Leadership', count: 2 },
  ];

  return (
    <div className="space-y-6">
      {/* Filter chips */}
      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f}
            onClick={() => setActiveFilter(f)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              activeFilter === f
                ? 'bg-primary-600 text-white'
                : 'bg-white border border-neutral-200 text-neutral-600 hover:bg-neutral-50'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Confirmed Skills */}
          <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
            <h3 className="text-base font-semibold text-neutral-900 mb-4">
              Confirmed Skills <span className="text-neutral-400 font-normal text-sm">({filtered.length})</span>
            </h3>
            <div className="flex flex-wrap gap-2">
              {filtered.map((s) => (
                <span
                  key={s.name}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-primary-100 text-primary-800 rounded-full text-sm font-medium"
                >
                  {s.name}
                  <span className={`text-xs px-1.5 py-0.5 rounded-full font-semibold ${levelColor[s.level]}`}>
                    {s.level}
                  </span>
                  <span className="text-xs text-primary-500">{s.years}y</span>
                </span>
              ))}
            </div>
          </div>

          {/* AI Suggested */}
          <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-4 h-4 text-ai-500" />
              <h3 className="text-base font-semibold text-neutral-900">AI Suggested Skills</h3>
              <span className="text-xs text-neutral-400">Based on your experience</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {AI_SUGGESTED.filter((s) => !dismissed.includes(s)).map((s) => (
                <span
                  key={s}
                  className="inline-flex items-center gap-2 px-2.5 py-1 bg-ai-50 border border-ai-200 text-ai-700 rounded-full text-sm font-medium"
                >
                  <Sparkles className="w-3 h-3" />
                  {s}
                  <span className="flex items-center gap-1 ml-1">
                    <button
                      className="text-success-600 hover:text-success-700 font-semibold text-xs"
                      onClick={() => setDismissed((d) => [...d, s])}
                    >
                      Add
                    </button>
                    <button
                      onClick={() => setDismissed((d) => [...d, s])}
                      className="text-neutral-400 hover:text-neutral-600"
                      aria-label={`Dismiss ${s}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                </span>
              ))}
              {AI_SUGGESTED.filter((s) => !dismissed.includes(s)).length === 0 && (
                <p className="text-sm text-neutral-400">No more suggestions at this time.</p>
              )}
            </div>
          </div>

          {/* Verified Skills */}
          <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
            <h3 className="text-base font-semibold text-neutral-900 mb-4">Verified Skills</h3>
            <div className="flex items-center gap-3 p-3 bg-success-50 border border-success-200 rounded-xl">
              <Shield className="w-5 h-5 text-success-600 shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-neutral-900">AWS Solutions Architect</p>
                <p className="text-xs text-neutral-500">Assessment Verified · Dec 2023</p>
              </div>
              <span className="flex items-center gap-1 px-2 py-0.5 bg-success-100 text-success-700 rounded-full text-xs font-semibold shrink-0">
                <CheckCircle className="w-3 h-3" /> Verified
              </span>
            </div>
          </div>

          {/* Add Skill */}
          <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
            <h3 className="text-base font-semibold text-neutral-900 mb-4">Add Skill</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddSkill()}
                placeholder="e.g. Rust, Machine Learning..."
                className="flex-1 px-3 py-2 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-400 focus:border-primary-400"
              />
              <button
                onClick={handleAddSkill}
                className="flex items-center gap-1.5 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
              >
                <Plus className="w-4 h-4" /> Add
              </button>
            </div>
            {addedSkills.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-3">
                {addedSkills.map((s) => (
                  <span key={s} className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-neutral-100 text-neutral-700 rounded-full text-sm font-medium">
                    {s}
                    <button onClick={() => setAddedSkills((prev) => prev.filter((x) => x !== s))}>
                      <X className="w-3 h-3 text-neutral-400 hover:text-neutral-600" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Category Breakdown */}
        <div className="space-y-6">
          <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
            <h3 className="text-base font-semibold text-neutral-900 mb-4">Category Breakdown</h3>
            <div className="space-y-3">
              {categoryData.map((c) => (
                <CategoryBar key={c.label} label={c.label} count={c.count} max={10} />
              ))}
            </div>
          </div>

          <div className="bg-gradient-to-br from-primary-50 to-secondary-50 border border-primary-200 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-primary-600" />
              <span className="text-sm font-semibold text-primary-800">Tip</span>
            </div>
            <p className="text-sm text-primary-700">
              Verify your skills with assessments to stand out to recruiters by up to 3×.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ---- Tab: Assessments ----

function AssessmentsTab() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
      {ASSESSMENTS.map((a) => (
        <div key={a.name} className="bg-white border border-neutral-200 rounded-xl p-5 shadow-sm flex flex-col gap-4">
          {/* Header */}
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-neutral-900">{a.name}</h3>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="px-2 py-0.5 bg-neutral-100 text-neutral-600 rounded-full text-xs font-medium">
                  {a.type}
                </span>
                <span className="flex items-center gap-1 text-xs text-neutral-400">
                  <Clock className="w-3 h-3" /> {a.duration} min
                </span>
              </div>
            </div>
            {a.status === 'completed' && (
              <span className="px-2 py-0.5 bg-success-100 text-success-700 rounded-full text-xs font-semibold shrink-0">
                Done
              </span>
            )}
          </div>

          {/* Difficulty */}
          <div className="flex items-center justify-between">
            <span className="text-xs text-neutral-500 font-medium">{a.difficulty}</span>
            <DifficultyDots dots={a.dots} />
          </div>

          {/* Score (if completed) */}
          {a.status === 'completed' && a.score !== undefined && (
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs text-neutral-500">
                  Completed {a.completedDate}
                </span>
                <span className="text-sm font-bold text-success-700">{a.score}%</span>
              </div>
              <div className="h-2 bg-neutral-100 rounded-full overflow-hidden">
                <div
                  className="h-2 bg-success-500 rounded-full"
                  style={{ width: `${a.score}%` }}
                />
              </div>
            </div>
          )}

          {/* Action Button */}
          {a.status === 'available' ? (
            <button className="mt-auto w-full px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-semibold hover:bg-primary-700 transition-colors flex items-center justify-center gap-2">
              <Star className="w-3.5 h-3.5" /> Start Assessment
            </button>
          ) : (
            <button className="mt-auto w-full px-4 py-2 border border-neutral-200 text-neutral-700 rounded-lg text-sm font-semibold hover:bg-neutral-50 transition-colors flex items-center justify-center gap-2">
              <RotateCcw className="w-3.5 h-3.5" /> Retake
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

// ---- Tab: Badges & Verification ----

const verificationDot: Record<string, string> = {
  'Self-Declared': 'bg-neutral-400',
  'AI-Inferred': 'bg-ai-500',
  'Assessment Verified': 'bg-success-500',
  'Credential Verified': 'bg-primary-500',
};

const verificationBg: Record<string, string> = {
  'Assessment Verified': 'bg-success-50 border-success-200 text-success-700',
  'Self-Declared': 'bg-neutral-50 border-neutral-200 text-neutral-500',
};

function BadgesTab() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {BADGES.map((b) => (
          <div key={b.name} className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm flex flex-col items-center gap-4 text-center">
            {/* Badge ring */}
            <div className={`w-20 h-20 rounded-full ring-4 ${b.ring} bg-gradient-to-br from-primary-100 to-secondary-100 flex items-center justify-center`}>
              <Award className="w-8 h-8 text-primary-600" />
            </div>

            <div>
              <h3 className="text-sm font-bold text-neutral-900">{b.name}</h3>
              <p className="text-xs text-neutral-400 mt-0.5">{b.date}</p>
            </div>

            <span className={`inline-flex items-center gap-1 px-2 py-1 border rounded-full text-xs font-semibold ${verificationBg[b.verificationLevel]}`}>
              {b.verificationLevel === 'Assessment Verified' ? (
                <CheckCircle className="w-3 h-3" />
              ) : (
                <Shield className="w-3 h-3" />
              )}
              {b.verificationLevel}
            </span>

            {b.canVerify && (
              <button className="w-full px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-semibold hover:bg-primary-700 transition-colors">
                Verify Now
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-sm">
        <h3 className="text-sm font-semibold text-neutral-900 mb-3">Verification Legend</h3>
        <div className="flex flex-wrap gap-5">
          {['Self-Declared', 'AI-Inferred', 'Assessment Verified', 'Credential Verified'].map((v) => (
            <div key={v} className="flex items-center gap-2">
              <div className={`w-2.5 h-2.5 rounded-full ${verificationDot[v]}`} />
              <span className="text-sm text-neutral-600">{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---- Main Export ----

export function CandidateSkills() {
  const [activeTab, setActiveTab] = useState<Tab>('My Skills');
  const tabs: Tab[] = ['My Skills', 'Assessments', 'Badges & Verification'];

  const renderTab = () => {
    switch (activeTab) {
      case 'My Skills': return <MySkillsTab />;
      case 'Assessments': return <AssessmentsTab />;
      case 'Badges & Verification': return <BadgesTab />;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Skills & Assessments</h1>
        <p className="text-sm text-neutral-500 mt-1">
          Verify your skills and stand out to recruiters.
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-1 bg-white border border-neutral-200 rounded-xl p-1 w-fit shadow-sm">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === tab
                ? 'bg-primary-600 text-white shadow-sm'
                : 'text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {renderTab()}
    </div>
  );
}
