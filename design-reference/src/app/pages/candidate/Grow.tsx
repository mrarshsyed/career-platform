import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  TrendingUp,
  TrendingDown,
  Sparkles,
  Shield,
  BookOpen,
  DollarSign,
  Zap,
  AlertTriangle,
  CheckCircle2,
  Clock,
  BarChart2,
  ChevronRight,
  Share2,
  Star,
  Target,
  Award,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  PlayCircle,
  Lock,
  MapPin,
  Info,
  Trophy,
  ShieldCheck,
  BarChart3,
} from 'lucide-react';

// ─────────────────────────────────────────────
// Tab definition
// ─────────────────────────────────────────────

const TABS = [
  { id: 'intelligence', label: 'Career Intelligence' },
  { id: 'skills', label: 'Skill Intelligence' },
  { id: 'assessments', label: 'Assessments' },
  { id: 'passport', label: 'Capability Passport' },
  { id: 'learning', label: 'Learning Plan' },
  { id: 'salary', label: 'Salary Intelligence' },
  { id: 'simulator', label: 'Career Simulator' },
  { id: 'risk', label: 'Career Risk Radar' },
];

// ─────────────────────────────────────────────
// Shared primitives
// ─────────────────────────────────────────────

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white rounded-2xl border border-neutral-200 shadow-sm p-6 ${className}`}>
      {children}
    </div>
  );
}

function StatTile({
  label,
  value,
  sub,
  accent = false,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div className={`rounded-xl p-4 ${accent ? 'bg-primary-50' : 'bg-neutral-50'}`}>
      <p className="text-xs text-neutral-500 mb-1">{label}</p>
      <p className={`text-xl font-bold ${accent ? 'text-primary-700' : 'text-neutral-900'}`}>{value}</p>
      {sub && <p className="text-xs text-success-600 mt-0.5">{sub}</p>}
    </div>
  );
}

function AiBadge({ label = 'AI' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-ai-50 text-ai-700 border border-ai-200">
      <Sparkles className="w-3 h-3" />
      {label}
    </span>
  );
}

function ProgressBar({ value, max = 100, color = 'bg-primary-500' }: { value: number; max?: number; color?: string }) {
  const pct = Math.min(100, Math.round((value / max) * 100));
  return (
    <div className="h-2 rounded-full bg-neutral-100 overflow-hidden">
      <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

// ─────────────────────────────────────────────
// Tab 1 — Career Intelligence
// ─────────────────────────────────────────────

function CareerIntelligence({ onTabSwitch }: { onTabSwitch: (tab: string) => void }) {
  const trendingSkills = [
    { name: 'AI Product Management', badge: 'UP', color: 'text-success-700 bg-success-50 border-success-200' },
    { name: 'LLM Integration', badge: 'NEW', color: 'text-ai-700 bg-ai-50 border-ai-200' },
    { name: 'Platform Engineering', badge: 'UP', color: 'text-success-700 bg-success-50 border-success-200' },
    { name: 'Technical Leadership', badge: 'UP', color: 'text-success-700 bg-success-50 border-success-200' },
    { name: 'Waterfall PM', badge: 'DOWN', color: 'text-error-700 bg-error-50 border-error-200' },
    { name: 'Manual QA Coord.', badge: 'DOWN', color: 'text-error-700 bg-error-50 border-error-200' },
    { name: 'Kubernetes', badge: 'NEW', color: 'text-ai-700 bg-ai-50 border-ai-200' },
    { name: 'GraphQL', badge: 'UP', color: 'text-success-700 bg-success-50 border-success-200' },
  ];

  const industries = [
    { name: 'Technology', pct: 67 },
    { name: 'Fintech', pct: 54 },
    { name: 'E-Commerce', pct: 48 },
    { name: 'Healthcare Tech', pct: 31 },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h2 className="text-xl font-bold text-neutral-900">Your Market Position</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-success-50 text-success-700 border border-success-200 uppercase tracking-wide">
              High Demand
            </span>
          </div>
          <p className="text-sm text-neutral-500">Real-time intelligence on your career market position</p>
        </div>
      </div>

      {/* Stat tiles */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Market Demand Score" value="82 / 100" sub="+5 this month" accent />
        <StatTile label="Role Competitiveness" value="Top 22%" sub="vs. 847 similar profiles" />
        <StatTile label="Est. Market Value" value="AED 28K–34K" sub="/month" />
        <StatTile label="Matching Opportunities" value="147" sub="roles available now" />
      </div>

      {/* Market Intelligence */}
      <Card>
        <div className="flex items-start gap-3 mb-4">
          <div className="p-2 rounded-lg bg-ai-50">
            <Sparkles className="w-4 h-4 text-ai-600" />
          </div>
          <div>
            <h3 className="font-semibold text-neutral-900">Market Intelligence</h3>
            <p className="text-sm text-neutral-600 mt-0.5">
              Your profile is in <span className="font-semibold text-success-700">HIGH demand</span> in UAE technology companies.
            </p>
          </div>
          <div className="ml-auto">
            <AiBadge label="AI Insight" />
          </div>
        </div>
        <ul className="space-y-2.5">
          {[
            'Senior Product Manager roles are growing 23% YoY in your target market',
            'Your 7+ years experience places you in the top 25% of candidates',
            'AI Product Management skills have seen 45% demand increase this quarter',
          ].map((insight, i) => (
            <li key={i} className="flex items-start gap-2 text-sm text-neutral-700">
              <TrendingUp className="w-4 h-4 text-success-500 mt-0.5 flex-shrink-0" />
              {insight}
            </li>
          ))}
        </ul>
      </Card>

      {/* Trending Skills */}
      <Card>
        <h3 className="font-semibold text-neutral-900 mb-4">Trending Skills in Your Market</h3>
        <div className="flex flex-wrap gap-2">
          {trendingSkills.map((s) => (
            <span
              key={s.name}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border ${s.color}`}
            >
              {s.badge === 'UP' && <ArrowUpRight className="w-3.5 h-3.5" />}
              {s.badge === 'DOWN' && <ArrowDownRight className="w-3.5 h-3.5" />}
              {s.badge === 'NEW' && <Plus className="w-3.5 h-3.5" />}
              {s.name}
              <span className="text-xs font-bold opacity-70">{s.badge}</span>
            </span>
          ))}
        </div>
      </Card>

      {/* Industries */}
      <Card>
        <h3 className="font-semibold text-neutral-900 mb-4">Industries Hiring Profiles Like Yours</h3>
        <div className="space-y-4">
          {industries.map((ind) => (
            <div key={ind.name}>
              <div className="flex justify-between mb-1.5">
                <span className="text-sm font-medium text-neutral-700">{ind.name}</span>
                <span className="text-sm font-semibold text-primary-600">{ind.pct}%</span>
              </div>
              <ProgressBar value={ind.pct} />
            </div>
          ))}
        </div>
      </Card>

      {/* Risk Preview */}
      <Card>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-warning-50">
              <AlertTriangle className="w-4 h-4 text-warning-600" />
            </div>
            <div>
              <h3 className="font-semibold text-neutral-900">Career Risk Radar</h3>
              <p className="text-sm text-neutral-600 mt-0.5">
                Risk Level: <span className="font-semibold text-warning-600">Moderate</span> · 3 skills showing declining demand
              </p>
            </div>
          </div>
          <button
            onClick={() => onTabSwitch('risk')}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-neutral-900 text-white text-sm font-medium hover:bg-neutral-700 transition-colors"
          >
            See Full Analysis <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </Card>
    </div>
  );
}

// ─────────────────────────────────────────────
// Tab 2 — Skill Intelligence
// ─────────────────────────────────────────────

type SkillFilter = 'all' | 'verified' | 'missing' | 'growing' | 'declining';

function SkillIntelligence() {
  const [filter, setFilter] = useState<SkillFilter>('all');

  const filterPills: { id: SkillFilter; label: string }[] = [
    { id: 'all', label: 'All Skills' },
    { id: 'verified', label: 'Verified' },
    { id: 'missing', label: 'Missing' },
    { id: 'growing', label: 'Growing' },
    { id: 'declining', label: 'Declining' },
  ];

  const mySkills = [
    { name: 'TypeScript', level: 'Expert', demand: 95, demandLabel: 'Very High', verification: 'Assessment Verified', verColor: 'text-success-700 bg-success-50 border-success-200' },
    { name: 'React', level: 'Expert', demand: 98, demandLabel: 'Very High', verification: 'Assessment Verified', verColor: 'text-success-700 bg-success-50 border-success-200' },
    { name: 'Node.js', level: 'Advanced', demand: 82, demandLabel: 'High', verification: 'AI-Inferred', verColor: 'text-ai-700 bg-ai-50 border-ai-200' },
    { name: 'AWS', level: 'Intermediate', demand: 91, demandLabel: 'Critical Gap', verification: 'Self-Declared', verColor: 'text-neutral-600 bg-neutral-100 border-neutral-300' },
    { name: 'Python', level: 'Intermediate', demand: 77, demandLabel: 'High', verification: 'Self-Declared', verColor: 'text-neutral-600 bg-neutral-100 border-neutral-300' },
    { name: 'System Design', level: 'Advanced', demand: 88, demandLabel: 'High', verification: 'Assessment Verified', verColor: 'text-success-700 bg-success-50 border-success-200' },
  ];

  const missingSkills = [
    { name: 'AWS', opportunities: 47, hours: 18, urgency: 'Critical' },
    { name: 'Kubernetes', opportunities: 23, hours: 12, urgency: 'High' },
    { name: 'GraphQL', opportunities: 19, hours: 8, urgency: 'Medium' },
  ];

  const growing = [
    { name: 'AI Product Management', pct: '+45%' },
    { name: 'LLM Integration', pct: '+38%' },
    { name: 'Platform Engineering', pct: '+31%' },
    { name: 'Technical Leadership', pct: '+28%' },
  ];

  return (
    <div className="space-y-6">
      {/* Filter pills */}
      <div className="flex gap-2 flex-wrap">
        {filterPills.map((p) => (
          <button
            key={p.id}
            onClick={() => setFilter(p.id)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors border ${
              filter === p.id
                ? 'bg-primary-600 text-white border-primary-600'
                : 'bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-50'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Skills I Have */}
      <Card>
        <h3 className="font-semibold text-neutral-900 mb-4">Skills I Have</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {mySkills.map((skill) => (
            <div key={skill.name} className="bg-neutral-50 rounded-xl p-4 border border-neutral-100">
              <div className="flex items-start justify-between mb-2">
                <span className="font-semibold text-neutral-900">{skill.name}</span>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${skill.verColor}`}>
                  {skill.verification}
                </span>
              </div>
              <p className="text-xs text-neutral-500 mb-2">{skill.level}</p>
              <div className="flex items-center gap-2">
                <ProgressBar value={skill.demand} />
                <span className="text-xs text-neutral-600 whitespace-nowrap">{skill.demandLabel}</span>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Missing Skills */}
      <Card>
        <div className="flex items-center gap-2 mb-4">
          <h3 className="font-semibold text-neutral-900">Skills Employers Want That You're Missing</h3>
          <AiBadge label="Gap Analysis" />
        </div>
        <div className="space-y-3">
          {missingSkills.map((skill) => (
            <div
              key={skill.name}
              className="flex items-center justify-between p-4 rounded-xl bg-warning-50 border border-warning-200"
            >
              <div className="flex items-center gap-4">
                <div className="p-2 rounded-lg bg-warning-100">
                  <AlertTriangle className="w-4 h-4 text-warning-600" />
                </div>
                <div>
                  <p className="font-semibold text-neutral-900">{skill.name}</p>
                  <p className="text-xs text-neutral-600">
                    Unlocks <span className="font-semibold text-warning-700">{skill.opportunities} opportunities</span> · {skill.hours}h to learn
                  </p>
                </div>
              </div>
              <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-warning-600 text-white text-sm font-medium hover:bg-warning-700 transition-colors whitespace-nowrap">
                <Plus className="w-3.5 h-3.5" /> Add to Plan
              </button>
            </div>
          ))}
        </div>
      </Card>

      {/* Growing Skills */}
      <Card>
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-4 h-4 text-success-600" />
          <h3 className="font-semibold text-neutral-900">Skills Gaining Demand</h3>
        </div>
        <div className="flex flex-wrap gap-3">
          {growing.map((s) => (
            <span
              key={s.name}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium bg-success-50 border border-success-200 text-success-800"
            >
              <ArrowUpRight className="w-3.5 h-3.5 text-success-600" />
              {s.name}
              <span className="font-bold text-success-700">{s.pct}</span>
            </span>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ─────────────────────────────────────────────
// Tab 3 — Assessments
// ─────────────────────────────────────────────

type AssessmentCategory = 'all' | 'Technical' | 'Functional' | 'Cognitive' | 'Communication' | 'Role-Specific';

function Assessments() {
  const [cat, setCat] = useState<AssessmentCategory>('all');

  const categories: AssessmentCategory[] = ['all', 'Technical', 'Functional', 'Cognitive', 'Communication', 'Role-Specific'];

  const assessments = [
    {
      name: 'TypeScript Advanced',
      category: 'Technical',
      duration: '45 min',
      difficulty: 'Hard',
      measures: 'Advanced patterns, generics, and type-level programming',
      strengthens: 'Strengthens 89 opportunities',
      status: 'Completed',
      score: '92nd percentile',
    },
    {
      name: 'System Design Fundamentals',
      category: 'Technical',
      duration: '60 min',
      difficulty: 'Hard',
      measures: 'Distributed systems, scalability, architectural thinking',
      strengthens: 'Strengthens 74 opportunities',
      status: 'Completed',
      score: '88%',
    },
    {
      name: 'AWS Cloud Practitioner',
      category: 'Technical',
      duration: '30 min',
      difficulty: 'Medium',
      measures: 'Core AWS services, cloud architecture fundamentals',
      strengthens: 'Strengthens 47 opportunities',
      status: 'Recommended',
    },
    {
      name: 'Product Strategy',
      category: 'Functional',
      duration: '40 min',
      difficulty: 'Medium',
      measures: 'Strategic product thinking, roadmap prioritisation',
      strengthens: 'Strengthens 23 opportunities',
      status: 'Available',
    },
    {
      name: 'Logical Reasoning',
      category: 'Cognitive',
      duration: '25 min',
      difficulty: 'Hard',
      measures: 'Pattern recognition, deductive reasoning, problem-solving',
      strengthens: 'Used in 89% of senior roles',
      status: 'Available',
    },
    {
      name: 'Numerical Reasoning',
      category: 'Cognitive',
      duration: '20 min',
      difficulty: 'Medium',
      measures: 'Data interpretation, quantitative analysis',
      strengthens: 'Used in 76% of senior roles',
      status: 'Available',
    },
  ];

  const filtered = cat === 'all' ? assessments : assessments.filter((a) => a.category === cat);

  const difficultyColor: Record<string, string> = {
    Hard: 'text-error-700 bg-error-50 border-error-200',
    Medium: 'text-warning-700 bg-warning-50 border-warning-200',
    Easy: 'text-success-700 bg-success-50 border-success-200',
  };

  return (
    <div className="space-y-6">
      {/* Category filter */}
      <div className="flex gap-2 flex-wrap">
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors border ${
              cat === c
                ? 'bg-primary-600 text-white border-primary-600'
                : 'bg-white text-neutral-600 border-neutral-200 hover:bg-neutral-50'
            }`}
          >
            {c === 'all' ? 'All' : c}
          </button>
        ))}
      </div>

      {/* Assessment cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((a) => (
          <Card key={a.name} className="flex flex-col">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h4 className="font-semibold text-neutral-900">{a.name}</h4>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-primary-50 text-primary-700 border border-primary-200">
                    {a.category}
                  </span>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${difficultyColor[a.difficulty]}`}>
                    {a.difficulty}
                  </span>
                  <span className="flex items-center gap-1 text-xs text-neutral-500">
                    <Clock className="w-3 h-3" /> {a.duration}
                  </span>
                </div>
              </div>
              {a.status === 'Completed' && (
                <CheckCircle2 className="w-5 h-5 text-success-500 flex-shrink-0" />
              )}
              {a.status === 'Recommended' && <AiBadge label="Recommended" />}
            </div>

            <p className="text-xs text-neutral-500 mb-3">{a.measures}</p>
            <p className="text-xs font-medium text-neutral-600 mb-4">{a.strengthens}</p>

            <div className="mt-auto">
              {a.status === 'Completed' ? (
                <div className="flex items-center justify-between p-3 rounded-lg bg-success-50 border border-success-200">
                  <span className="text-sm font-semibold text-success-700">Score: {a.score}</span>
                  <CheckCircle2 className="w-4 h-4 text-success-600" />
                </div>
              ) : (
                <button className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-primary-600 text-white text-sm font-medium hover:bg-primary-700 transition-colors">
                  <PlayCircle className="w-4 h-4" />
                  Take Assessment
                </button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Tab 4 — Capability Passport
// ─────────────────────────────────────────────

function CapabilityPassport() {
  const legend = [
    { label: 'Self-Declared', color: 'text-neutral-600 bg-neutral-100 border-neutral-300' },
    { label: 'AI-Inferred', color: 'text-ai-700 bg-ai-50 border-ai-200' },
    { label: 'Assessment Verified', color: 'text-success-700 bg-success-50 border-success-200' },
    { label: 'Credential Verified', color: 'text-secondary-600 bg-secondary-50 border-secondary-100' },
  ];

  const skills = [
    { name: 'TypeScript', level: 'Expert', verification: 'Assessment Verified', score: '92nd percentile', warn: false },
    { name: 'React', level: 'Expert', verification: 'Assessment Verified', score: '88%', warn: false },
    { name: 'System Design', level: 'Advanced', verification: 'Assessment Verified', score: '88%', warn: false },
    { name: 'Node.js', level: 'Advanced', verification: 'AI-Inferred', score: null, warn: false },
    { name: 'Python', level: 'Intermediate', verification: 'Self-Declared', score: null, warn: true },
    { name: 'AWS', level: 'Intermediate', verification: 'Self-Declared', score: null, warn: true },
    { name: 'English', level: 'C1', verification: 'Credential Verified', score: null, warn: false },
    { name: 'Product Strategy', level: 'Advanced', verification: 'AI-Inferred', score: null, warn: false },
    { name: 'Leadership', level: 'Intermediate', verification: 'Self-Declared', score: null, warn: true },
    { name: 'Logical Reasoning', level: null, verification: 'Assessment Verified', score: '87th percentile', warn: false },
    { name: 'Numerical Reasoning', level: null, verification: 'Assessment Verified', score: '91st percentile', warn: false },
  ];

  const verColor: Record<string, string> = {
    'Self-Declared': 'text-neutral-600 bg-neutral-100 border-neutral-300',
    'AI-Inferred': 'text-ai-700 bg-ai-50 border-ai-200',
    'Assessment Verified': 'text-success-700 bg-success-50 border-success-200',
    'Credential Verified': 'text-secondary-600 bg-secondary-50 border-secondary-100',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-primary-50 border border-primary-200">
            <Shield className="w-6 h-6 text-primary-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-neutral-900">My Capability Passport</h2>
            <p className="text-sm text-neutral-500">Your verified professional capability layer</p>
          </div>
        </div>
        <button className="flex items-center gap-2 px-4 py-2 rounded-lg border border-neutral-200 bg-white text-sm font-medium text-neutral-700 hover:bg-neutral-50 transition-colors">
          <Share2 className="w-4 h-4" />
          Share Selected Capabilities
        </button>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-2">
        {legend.map((l) => (
          <span key={l.label} className={`text-xs font-medium px-3 py-1.5 rounded-full border ${l.color}`}>
            {l.label}
          </span>
        ))}
      </div>

      {/* Skills grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {skills.map((s) => (
          <div
            key={s.name}
            className={`bg-white rounded-xl border p-4 ${
              s.warn ? 'border-warning-300 bg-warning-50' : 'border-neutral-200'
            }`}
          >
            <div className="flex items-start justify-between mb-2">
              <span className="font-semibold text-neutral-900">{s.name}</span>
              {s.warn && <AlertTriangle className="w-4 h-4 text-warning-500 flex-shrink-0" />}
            </div>
            {s.level && <p className="text-xs text-neutral-500 mb-2">{s.level}</p>}
            {s.score && <p className="text-xs font-medium text-neutral-700 mb-2">{s.score}</p>}
            <div className="flex items-center justify-between">
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${verColor[s.verification]}`}>
                {s.verification}
              </span>
              {(s.verification === 'Self-Declared' || s.verification === 'AI-Inferred') && (
                <button className="text-xs text-primary-600 font-medium hover:text-primary-700 flex items-center gap-1">
                  <Award className="w-3 h-3" /> Verify
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Tab 5 — Learning Plan
// ─────────────────────────────────────────────

type WeekStatus = 'completed' | 'in-progress' | 'upcoming';

function LearningPlan() {
  const weeks: {
    week: number;
    title: string;
    hours: number | null;
    status: WeekStatus;
    progress?: number;
  }[] = [
    { week: 1, title: 'Advanced TypeScript Patterns', hours: 12, status: 'completed' },
    { week: 2, title: 'System Design Deep Dive', hours: 18, status: 'completed' },
    { week: 3, title: 'AWS Cloud Fundamentals', hours: 20, status: 'in-progress', progress: 40 },
    { week: 4, title: 'Kubernetes Basics', hours: 12, status: 'upcoming' },
    { week: 5, title: 'GraphQL & API Design', hours: 10, status: 'upcoming' },
    { week: 6, title: 'Assessment Week: AWS + Kubernetes', hours: null, status: 'upcoming' },
    { week: 7, title: 'AI/ML Product Fundamentals', hours: 15, status: 'upcoming' },
    { week: 8, title: 'Complete Capability Passport', hours: null, status: 'upcoming' },
  ];

  const statusConfig: Record<WeekStatus, { label: string; labelColor: string; border: string; bg: string }> = {
    completed: { label: 'Completed', labelColor: 'text-success-700', border: 'border-success-200', bg: 'bg-success-50' },
    'in-progress': { label: 'In Progress', labelColor: 'text-primary-700', border: 'border-primary-200', bg: 'bg-primary-50' },
    upcoming: { label: 'Upcoming', labelColor: 'text-neutral-500', border: 'border-neutral-200', bg: 'bg-white' },
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h2 className="text-xl font-bold text-neutral-900">My Learning Plan</h2>
            <AiBadge label="AI-Generated" />
          </div>
          <p className="text-sm text-neutral-500">Built around your career goals and skill gaps</p>
        </div>
      </div>

      {/* Progress overview */}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-neutral-700">Overall Progress</span>
          <span className="text-sm font-bold text-primary-600">3 of 8 goals completed</span>
        </div>
        <ProgressBar value={3} max={8} />
      </Card>

      {/* Weekly plan */}
      <div className="space-y-3">
        {weeks.map((w) => {
          const cfg = statusConfig[w.status];
          return (
            <div key={w.week} className={`rounded-xl border ${cfg.border} ${cfg.bg} p-4`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                    w.status === 'completed'
                      ? 'bg-success-500 text-white'
                      : w.status === 'in-progress'
                      ? 'bg-primary-600 text-white'
                      : 'bg-neutral-200 text-neutral-500'
                  }`}>
                    {w.status === 'completed' ? '✓' : w.week}
                  </div>
                  <div>
                    <p className="font-semibold text-neutral-900">{w.title}</p>
                    <div className="flex items-center gap-3 mt-0.5">
                      {w.hours && (
                        <span className="flex items-center gap-1 text-xs text-neutral-500">
                          <Clock className="w-3 h-3" /> {w.hours}h
                        </span>
                      )}
                      <span className={`text-xs font-medium ${cfg.labelColor}`}>{cfg.label}</span>
                    </div>
                  </div>
                </div>
                {w.status === 'in-progress' && (
                  <button className="px-3 py-1.5 rounded-lg bg-primary-600 text-white text-xs font-medium hover:bg-primary-700 transition-colors">
                    Continue
                  </button>
                )}
                {w.status === 'upcoming' && (
                  <Lock className="w-4 h-4 text-neutral-300" />
                )}
              </div>
              {w.status === 'in-progress' && w.progress !== undefined && (
                <div className="mt-3">
                  <div className="flex justify-between mb-1">
                    <span className="text-xs text-neutral-500">Progress</span>
                    <span className="text-xs font-medium text-primary-600">{w.progress}%</span>
                  </div>
                  <ProgressBar value={w.progress} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Expected impact */}
      <Card className="bg-ai-50 border-ai-200">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-4 h-4 text-ai-600" />
          <h3 className="font-semibold text-neutral-900">Expected Career Impact</h3>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="bg-white rounded-xl p-4 border border-ai-200">
            <p className="text-xs text-neutral-500 mb-1">Career Strength</p>
            <p className="text-lg font-bold text-ai-700">+12%</p>
          </div>
          <div className="bg-white rounded-xl p-4 border border-ai-200">
            <p className="text-xs text-neutral-500 mb-1">Additional Opportunities</p>
            <p className="text-lg font-bold text-ai-700">+67 roles</p>
          </div>
          <div className="bg-white rounded-xl p-4 border border-ai-200">
            <p className="text-xs text-neutral-500 mb-1">Est. Salary Increase</p>
            <p className="text-lg font-bold text-ai-700">+AED 3K–5K/mo</p>
          </div>
        </div>
      </Card>
    </div>
  );
}

// ─────────────────────────────────────────────
// Tab 6 — Salary Intelligence
// ─────────────────────────────────────────────

function SalaryIntelligence() {
  const comparisons = [
    {
      label: 'Current Role',
      title: 'Senior Product Manager',
      range: 'AED 28,000 – 34,000',
      sub: 'Your current market range',
      color: 'border-primary-200 bg-primary-50',
      titleColor: 'text-primary-700',
    },
    {
      label: 'Target Role',
      title: 'Senior Engineering Manager',
      range: 'AED 38,000 – 48,000',
      sub: 'Promotion pathway',
      color: 'border-success-200 bg-success-50',
      titleColor: 'text-success-700',
    },
    {
      label: 'Premium Market',
      title: 'Saudi Arabia',
      range: 'AED 42,000 – 55,000',
      sub: 'Geographic opportunity',
      color: 'border-ai-200 bg-ai-50',
      titleColor: 'text-ai-700',
    },
  ];

  const skillImpacts = [
    { skill: 'AWS', impact: '+AED 3,500', monthly: '/month', demand: 'Critical Gap' },
    { skill: 'AI Product Management', impact: '+AED 4,200', monthly: '/month', demand: 'High Demand' },
    { skill: 'Technical Leadership', impact: '+AED 5,500', monthly: '/month', demand: 'Very High' },
    { skill: 'Kubernetes', impact: '+AED 2,800', monthly: '/month', demand: 'Growing' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-xl font-bold text-neutral-900">My Market Value</h2>
            <span className="flex items-center gap-1 text-sm text-neutral-500">
              <MapPin className="w-3.5 h-3.5" /> UAE · Senior Product Manager
            </span>
          </div>
          <p className="text-sm text-neutral-500">Based on current market data and your profile</p>
        </div>
      </div>

      {/* Big salary display */}
      <Card className="text-center bg-gradient-to-br from-primary-50 to-ai-50 border-primary-200">
        <p className="text-xs font-medium text-neutral-500 uppercase tracking-wider mb-2">Estimated Current Market Range</p>
        <p className="text-4xl font-bold text-neutral-900 mb-1">AED 28,000 – 34,000</p>
        <p className="text-sm text-neutral-500">/month</p>
        <p className="mt-4 text-sm text-success-700 font-medium">
          Your estimated market value has increased 8% in the past 12 months
        </p>
      </Card>

      {/* Comparison tiles */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {comparisons.map((c) => (
          <div key={c.label} className={`rounded-xl border p-4 ${c.color}`}>
            <span className="text-xs font-medium text-neutral-500 uppercase tracking-wide">{c.label}</span>
            <p className={`font-semibold mt-1 mb-1 ${c.titleColor}`}>{c.title}</p>
            <p className="text-lg font-bold text-neutral-900">{c.range}</p>
            <p className="text-xs text-neutral-500 mt-0.5">{c.sub}</p>
          </div>
        ))}
      </div>

      {/* Skills with salary impact */}
      <Card>
        <div className="flex items-center gap-2 mb-4">
          <DollarSign className="w-4 h-4 text-success-600" />
          <h3 className="font-semibold text-neutral-900">Skills With Salary Impact</h3>
          <AiBadge label="AI Estimate" />
        </div>
        <div className="space-y-3">
          {skillImpacts.map((s) => (
            <div key={s.skill} className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 border border-neutral-100">
              <div>
                <p className="font-medium text-neutral-900">{s.skill}</p>
                <span className="text-xs text-neutral-500">{s.demand}</span>
              </div>
              <div className="text-right">
                <span className="text-base font-bold text-success-700">{s.impact}</span>
                <span className="text-xs text-neutral-500">{s.monthly}</span>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Disclaimer */}
      <div className="flex items-start gap-2 p-4 rounded-xl bg-neutral-50 border border-neutral-200">
        <Info className="w-4 h-4 text-neutral-400 mt-0.5 flex-shrink-0" />
        <p className="text-xs text-neutral-500">
          Salary estimates are indicative ranges based on market data. Actual compensation varies by company, experience level, negotiation, and other factors.
        </p>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Tab 7 — Career Simulator
// ─────────────────────────────────────────────

function CareerSimulator() {
  const [query, setQuery] = useState('');

  const suggestions = [
    'What if I learn AWS?',
    'What if I move to Saudi Arabia?',
    'What if I become an Engineering Manager?',
  ];

  const scenarios = [
    {
      question: 'What if I learn AWS?',
      outcomes: [
        { label: 'Career Opportunities', value: '+47 relevant roles unlocked', positive: true },
        { label: 'Salary Impact', value: '+AED 3,500/month average', positive: true },
        { label: 'Time to Ready', value: '3-4 months', positive: null },
        { label: 'Transition Difficulty', value: 'Medium', positive: null },
      ],
    },
    {
      question: 'What if I move to Saudi Arabia?',
      outcomes: [
        { label: 'Career Opportunities', value: 'Access to 234 additional roles', positive: true },
        { label: 'Salary Impact', value: '+40-60% compensation increase', positive: true },
        { label: 'Demand', value: 'Very High for your profile', positive: true },
        { label: 'Key Requirement', value: 'Arabic language (optional for tech)', positive: null },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3 mb-1">
          <h2 className="text-xl font-bold text-neutral-900">What If? Career Simulator</h2>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-warning-50 text-warning-700 border border-warning-200 uppercase">
            Beta
          </span>
        </div>
        <p className="text-sm text-neutral-500">Explore career scenarios and see predicted outcomes</p>
      </div>

      {/* Input */}
      <Card>
        <div className="flex gap-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Try a scenario..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-neutral-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300 bg-neutral-50"
          />
          <button className="px-5 py-2.5 rounded-xl bg-primary-600 text-white text-sm font-medium hover:bg-primary-700 transition-colors flex items-center gap-2">
            <Zap className="w-4 h-4" /> Simulate
          </button>
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          {suggestions.map((s) => (
            <button
              key={s}
              onClick={() => setQuery(s)}
              className="text-xs px-3 py-1.5 rounded-full bg-neutral-100 text-neutral-600 hover:bg-primary-50 hover:text-primary-700 transition-colors border border-neutral-200"
            >
              {s}
            </button>
          ))}
        </div>
      </Card>

      {/* Recent scenarios */}
      <div>
        <h3 className="font-semibold text-neutral-700 mb-3">Recent Scenarios</h3>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {scenarios.map((sc) => (
            <Card key={sc.question}>
              <div className="flex items-start gap-2 mb-4">
                <Zap className="w-4 h-4 text-ai-600 mt-0.5 flex-shrink-0" />
                <p className="font-semibold text-neutral-900">{sc.question}</p>
              </div>
              <div className="space-y-2.5">
                {sc.outcomes.map((o) => (
                  <div key={o.label} className="flex items-start justify-between gap-2">
                    <span className="text-xs text-neutral-500">{o.label}</span>
                    <span className={`text-xs font-semibold text-right ${
                      o.positive === true
                        ? 'text-success-700'
                        : o.positive === false
                        ? 'text-error-700'
                        : 'text-neutral-700'
                    }`}>
                      {o.value}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Disclaimer */}
      <div className="flex items-start gap-2 p-4 rounded-xl bg-ai-50 border border-ai-200">
        <Sparkles className="w-4 h-4 text-ai-600 mt-0.5 flex-shrink-0" />
        <p className="text-xs text-ai-700">
          Scenarios are AI predictions based on market data and your profile. They are not guarantees of specific outcomes.
        </p>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Tab 8 — Career Risk Radar
// ─────────────────────────────────────────────

function CareerRiskRadar() {
  const score = 42;
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;

  const risks = [
    {
      title: 'Skill Demand Decline',
      level: 'MODERATE',
      levelColor: 'text-warning-700 bg-warning-50 border-warning-200',
      icon: <TrendingDown className="w-4 h-4 text-warning-600" />,
      bg: 'bg-warning-50 border-warning-200',
      body: '3 skills in your profile are seeing declining demand: Traditional Scrum Mastery, Waterfall PM, Manual Testing coordination.',
    },
    {
      title: 'Automation Exposure',
      level: 'LOW',
      levelColor: 'text-success-700 bg-success-50 border-success-200',
      icon: <Zap className="w-4 h-4 text-success-600" />,
      bg: 'bg-success-50 border-success-200',
      body: 'Your current role has moderate automation exposure. Strategic and stakeholder management skills remain highly human-centric.',
    },
    {
      title: 'Industry Contraction',
      level: 'LOW',
      levelColor: 'text-success-700 bg-success-50 border-success-200',
      icon: <BarChart2 className="w-4 h-4 text-success-600" />,
      bg: 'bg-success-50 border-success-200',
      body: 'Tech sector demand remains strong in your target markets. Some caution advised in legacy enterprise software.',
    },
  ];

  const actions = [
    {
      title: 'Learn AI Product Management',
      cta: 'Add to Learning Plan',
      icon: <BookOpen className="w-4 h-4" />,
      color: 'bg-ai-600 hover:bg-ai-700',
    },
    {
      title: 'Complete AWS Certification',
      cta: 'Take Assessment',
      icon: <Award className="w-4 h-4" />,
      color: 'bg-primary-600 hover:bg-primary-700',
    },
    {
      title: 'Add Leadership Achievement',
      cta: 'Update Profile',
      icon: <Star className="w-4 h-4" />,
      color: 'bg-neutral-800 hover:bg-neutral-700',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h2 className="text-xl font-bold text-neutral-900">Career Risk Radar</h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-warning-50 text-warning-700 border border-warning-200 uppercase tracking-wide">
              Moderate Risk
            </span>
          </div>
          <p className="text-sm text-neutral-500">Understanding your career resilience and exposure</p>
        </div>
      </div>

      {/* Risk score */}
      <Card className="flex flex-col items-center py-8">
        <div className="relative w-32 h-32 mb-4">
          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
            <circle cx="50" cy="50" r={radius} fill="none" stroke="#e5e7eb" strokeWidth="10" />
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="#f59e0b"
              strokeWidth="10"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold text-neutral-900">{score}</span>
            <span className="text-xs text-neutral-500">/100</span>
          </div>
        </div>
        <p className="text-base font-semibold text-neutral-700">Your Career Resilience Score</p>
        <p className="text-sm text-neutral-500 mt-1">Moderate — room for improvement</p>
      </Card>

      {/* Risk categories */}
      <div className="space-y-3">
        {risks.map((r) => (
          <div key={r.title} className={`rounded-xl border p-4 ${r.bg}`}>
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-2">
                {r.icon}
                <span className="font-semibold text-neutral-900">{r.title}</span>
              </div>
              <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${r.levelColor}`}>
                {r.level}
              </span>
            </div>
            <p className="text-sm text-neutral-600">{r.body}</p>
          </div>
        ))}
      </div>

      {/* Recommended actions */}
      <Card>
        <h3 className="font-semibold text-neutral-900 mb-4">Recommended Actions</h3>
        <div className="space-y-3">
          {actions.map((a) => (
            <div key={a.title} className="flex items-center justify-between p-3 rounded-xl bg-neutral-50 border border-neutral-100">
              <p className="font-medium text-neutral-800">{a.title}</p>
              <button className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white text-xs font-medium transition-colors ${a.color}`}>
                {a.icon}
                {a.cta}
              </button>
            </div>
          ))}
        </div>
      </Card>

      {/* Emerging opportunities */}
      <div className="flex items-start gap-3 p-4 rounded-xl bg-ai-50 border border-ai-200">
        <Sparkles className="w-4 h-4 text-ai-600 mt-0.5 flex-shrink-0" />
        <p className="text-sm text-ai-700">
          <span className="font-semibold">2 emerging skills</span> could significantly strengthen your position:{' '}
          <span className="font-semibold">AI/ML Product Strategy</span> and{' '}
          <span className="font-semibold">Platform Engineering</span>.
        </p>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Root export
// ─────────────────────────────────────────────

export function CandidateGrow() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('intelligence');

  const renderContent = () => {
    switch (activeTab) {
      case 'intelligence': return <CareerIntelligence onTabSwitch={setActiveTab} />;
      case 'skills':       return <SkillIntelligence />;
      case 'assessments':  return <Assessments />;
      case 'passport':     return <CapabilityPassport />;
      case 'learning':     return <LearningPlan />;
      case 'salary':       return <SalaryIntelligence />;
      case 'simulator':    return <CareerSimulator />;
      case 'risk':         return <CareerRiskRadar />;
      default:             return <CareerIntelligence onTabSwitch={setActiveTab} />;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Page heading */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-1">
          <TrendingUp className="w-6 h-6 text-primary-600" />
          <h1 className="text-2xl font-bold text-neutral-900">Grow</h1>
          <AiBadge label="AI-Powered" />
        </div>
        <p className="text-sm text-neutral-500">Your personal career intelligence and growth engine</p>
      </div>

      {/* Tab bar */}
      <div className="overflow-x-auto mb-8">
        <div className="flex gap-2 min-w-max pb-1">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                activeTab === tab.id
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'text-neutral-600 hover:bg-neutral-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      {renderContent()}

      {/* AI Career Tools Hub */}
      <div className="mt-12 border-t border-neutral-100 pt-10">
        <div className="flex items-center gap-2 mb-6">
          <Sparkles className="w-5 h-5 text-ai-500" />
          <h2 className="text-lg font-bold text-neutral-900">AI Career Tools</h2>
          <span className="text-xs bg-ai-100 text-ai-700 px-2 py-0.5 rounded-full font-medium">Advanced</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: Trophy,
              label: 'Promotion Readiness',
              desc: 'AI analysis of your promotion potential and readiness score.',
              route: '/candidate/promotion',
              color: 'from-yellow-50 to-orange-50 border-yellow-200',
              iconColor: 'text-yellow-600',
            },
            {
              icon: TrendingUp,
              label: 'Growth Mode',
              desc: 'Set ambitious goals and let AI chart your acceleration path.',
              route: '/candidate/growth-mode',
              color: 'from-primary-50 to-blue-50 border-primary-200',
              iconColor: 'text-primary-600',
            },
            {
              icon: BarChart3,
              label: 'Offer Analyzer',
              desc: 'Deep-dive AI analysis on compensation, equity, and culture fit.',
              route: '/candidate/offer-analyzer',
              color: 'from-green-50 to-emerald-50 border-green-200',
              iconColor: 'text-green-600',
            },
            {
              icon: ShieldCheck,
              label: 'AI Trust Center',
              desc: 'Review how AI uses your data and manage your privacy preferences.',
              route: '/candidate/ai-trust',
              color: 'from-neutral-50 to-slate-50 border-neutral-200',
              iconColor: 'text-neutral-600',
            },
          ].map(({ icon: Icon, label, desc, route, color, iconColor }) => (
            <button
              key={route}
              onClick={() => navigate(route)}
              className={`bg-gradient-to-br ${color} border rounded-2xl p-5 text-left group hover:shadow-md transition-all duration-200`}
            >
              <div className={`w-9 h-9 rounded-xl bg-white/80 flex items-center justify-center mb-3 ${iconColor} group-hover:scale-110 transition-transform`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="text-sm font-semibold text-neutral-900 mb-1">{label}</div>
              <div className="text-xs text-neutral-500 leading-relaxed">{desc}</div>
              <div className={`mt-3 text-xs font-medium ${iconColor} flex items-center gap-1`}>
                Open <span className="group-hover:translate-x-0.5 transition-transform inline-block">→</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
