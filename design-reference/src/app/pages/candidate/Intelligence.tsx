import { Lock, Sparkles, TrendingUp, ChevronRight, BookOpen, Award, Briefcase } from 'lucide-react';

function ProgressBar({ value, color = 'bg-primary-500', height = 'h-2' }: { value: number; color?: string; height?: string }) {
  return (
    <div className={`w-full ${height} bg-neutral-100 rounded-full overflow-hidden`}>
      <div className={`${height} ${color} rounded-full transition-all`} style={{ width: `${value}%` }} />
    </div>
  );
}

function BetaBadge() {
  return (
    <span className="px-1.5 py-0.5 bg-ai-100 text-ai-700 rounded text-xs font-bold tracking-wide">
      BETA
    </span>
  );
}

function ComingSoonOverlay() {
  return (
    <div className="absolute inset-0 bg-white/80 backdrop-blur-[2px] rounded-2xl flex items-center justify-center">
      <div className="text-center">
        <Lock className="w-6 h-6 text-neutral-400 mx-auto mb-1.5" />
        <span className="text-xs font-bold text-neutral-500 uppercase tracking-wide">Coming Soon</span>
      </div>
    </div>
  );
}

// SVG ring for career strength score
function ScoreRing({ score }: { score: number }) {
  const r = 30;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - score / 100);
  return (
    <svg width="72" height="72" viewBox="0 0 72 72">
      <circle cx="36" cy="36" r={r} fill="none" stroke="#e7e5e4" strokeWidth="6" />
      <circle
        cx="36"
        cy="36"
        r={r}
        fill="none"
        stroke="#6366f1"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        transform="rotate(-90 36 36)"
      />
      <text x="36" y="41" textAnchor="middle" fontSize="14" fontWeight="700" fill="#292524">
        {score}
      </text>
    </svg>
  );
}

function CareerStrengthCard() {
  const breakdowns = [
    { label: 'Experience', value: 85, color: 'bg-primary-500' },
    { label: 'Skills', value: 70, color: 'bg-primary-500' },
    { label: 'Market Demand', value: 65, color: 'bg-ai-500' },
    { label: 'Qualifications', value: 78, color: 'bg-secondary-500' },
    { label: 'Career Progression', value: 60, color: 'bg-warning-500' },
  ];

  return (
    <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm flex flex-col gap-4">
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h3 className="text-base font-semibold text-neutral-900">Career Strength</h3>
            <BetaBadge />
          </div>
          <p className="text-xs text-neutral-500">Your overall career profile score</p>
        </div>
        <div className="text-right">
          <ScoreRing score={72} />
          <div className="flex items-center gap-1 justify-end mt-1">
            <TrendingUp className="w-3 h-3 text-success-500" />
            <span className="text-xs text-success-600 font-semibold">+4 this month</span>
          </div>
        </div>
      </div>
      <div className="space-y-2.5">
        {breakdowns.map((b) => (
          <div key={b.label}>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-neutral-600">{b.label}</span>
              <span className="font-semibold text-neutral-900">{b.value}%</span>
            </div>
            <ProgressBar value={b.value} color={b.color} />
          </div>
        ))}
      </div>
    </div>
  );
}

function CareerPathCard() {
  const steps = [
    { role: 'Senior Software Engineer', readiness: 100, current: true },
    { role: 'Staff Engineer / Principal', readiness: 62, current: false },
    { role: 'Engineering Director', readiness: 35, current: false },
  ];

  const missing = ['Terraform', 'System Design (Advanced)', 'Cross-team leadership'];

  return (
    <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm flex flex-col gap-4">
      <div className="flex items-center gap-2 mb-1">
        <h3 className="text-base font-semibold text-neutral-900">Career Path</h3>
        <BetaBadge />
      </div>
      <div className="space-y-3">
        {steps.map((s, i) => (
          <div key={s.role} className="flex items-center gap-3">
            <div className={`flex-col items-center hidden sm:flex`}>
              <div className={`w-3 h-3 rounded-full border-2 ${s.current ? 'bg-primary-500 border-primary-500' : 'bg-white border-neutral-300'}`} />
              {i < steps.length - 1 && <div className="w-0.5 h-6 bg-neutral-200 mt-1" />}
            </div>
            <div className="flex-1">
              <div className="flex justify-between items-center mb-1">
                <span className={`text-xs font-semibold ${s.current ? 'text-primary-700' : 'text-neutral-700'}`}>
                  {s.role}
                  {s.current && <span className="ml-2 px-1.5 py-0.5 bg-primary-100 text-primary-600 rounded text-xs">Current</span>}
                </span>
                <span className="text-xs font-bold text-neutral-600">{s.readiness}%</span>
              </div>
              <ProgressBar
                value={s.readiness}
                color={s.current ? 'bg-primary-500' : s.readiness > 50 ? 'bg-ai-500' : 'bg-warning-500'}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="pt-2 border-t border-neutral-100">
        <p className="text-xs font-semibold text-neutral-500 mb-2">Missing skills for next role</p>
        <div className="flex flex-wrap gap-1.5">
          {missing.map((s) => (
            <span key={s} className="px-2 py-0.5 bg-warning-50 border border-warning-200 text-warning-700 rounded-full text-xs font-medium">
              {s}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function SkillGapCard() {
  const gaps = [
    { skill: 'AWS Advanced', gap: 37, color: 'bg-warning-500' },
    { skill: 'Terraform', gap: 22, color: 'bg-warning-400' },
    { skill: 'Go', gap: 18, color: 'bg-warning-400' },
    { skill: 'Kafka', gap: 15, color: 'bg-warning-300' },
    { skill: 'System Design', gap: 28, color: 'bg-error-400' },
  ];

  return (
    <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm flex flex-col gap-4">
      <div className="flex items-center gap-2 mb-1">
        <h3 className="text-base font-semibold text-neutral-900">Skill Gap Analysis</h3>
        <BetaBadge />
      </div>
      <p className="text-xs text-neutral-500 -mt-2">Gap vs. top candidates in your field</p>
      <div className="space-y-2.5">
        {gaps.map((g) => (
          <div key={g.skill}>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-neutral-600">{g.skill}</span>
              <span className="font-semibold text-warning-700">-{g.gap}%</span>
            </div>
            <ProgressBar value={g.gap} color={g.color} />
          </div>
        ))}
      </div>
    </div>
  );
}

function SalaryCard() {
  return (
    <div className="relative bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm opacity-60">
      <div className="flex items-center gap-2 mb-2">
        <h3 className="text-base font-semibold text-neutral-900">Salary Intelligence</h3>
      </div>
      <p className="text-xs text-neutral-500">Market salary benchmarks for your role</p>
      <div className="mt-4 space-y-2">
        <div className="h-3 bg-neutral-100 rounded-full w-3/4" />
        <div className="h-3 bg-neutral-100 rounded-full w-1/2" />
        <div className="h-3 bg-neutral-100 rounded-full w-2/3" />
      </div>
      <ComingSoonOverlay />
    </div>
  );
}

function MarketDemandCard() {
  return (
    <div className="relative bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm opacity-60">
      <div className="flex items-center gap-2 mb-2">
        <h3 className="text-base font-semibold text-neutral-900">Market Demand</h3>
      </div>
      <p className="text-xs text-neutral-500">Demand trends for your role</p>
      <div className="mt-4 space-y-2">
        <div className="h-3 bg-neutral-100 rounded-full w-full" />
        <div className="h-3 bg-neutral-100 rounded-full w-4/5" />
        <div className="h-3 bg-neutral-100 rounded-full w-3/5" />
      </div>
      <ComingSoonOverlay />
    </div>
  );
}

function CareerReadinessCard() {
  const dims = [
    { label: 'Technical Skills', value: 78, color: 'bg-primary-500' },
    { label: 'Leadership', value: 55, color: 'bg-secondary-500' },
    { label: 'Market Fit', value: 82, color: 'bg-success-500' },
    { label: 'Profile Quality', value: 87, color: 'bg-ai-500' },
    { label: 'Industry Knowledge', value: 65, color: 'bg-warning-500' },
  ];

  return (
    <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm flex flex-col gap-4">
      <div className="flex items-center gap-2 mb-1">
        <h3 className="text-base font-semibold text-neutral-900">Career Readiness</h3>
        <BetaBadge />
      </div>
      <div className="space-y-2.5">
        {dims.map((d) => (
          <div key={d.label}>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-neutral-600">{d.label}</span>
              <span className="font-semibold text-neutral-900">{d.value}%</span>
            </div>
            <ProgressBar value={d.value} color={d.color} />
          </div>
        ))}
      </div>
    </div>
  );
}

// Career Path Expanded Section
function CareerPathExpanded() {
  const roles = [
    {
      title: 'Senior Software Engineer',
      subtitle: 'Current Role',
      readiness: 100,
      salary: '$160k – $200k',
      missing: [],
      current: true,
    },
    {
      title: 'Staff Engineer / Principal Engineer',
      subtitle: 'Next Step',
      readiness: 62,
      salary: '$200k – $280k',
      missing: ['Terraform', 'System Design (Adv)', 'Tech Leadership'],
      current: false,
    },
    {
      title: 'Engineering Director / VP Engineering',
      subtitle: 'Future Goal',
      readiness: 35,
      salary: '$280k – $450k',
      missing: ['P&L Management', 'Org Design', 'Executive Communication'],
      current: false,
    },
  ];

  const paths = [
    {
      icon: BookOpen,
      title: 'Specialist Path',
      sub: 'Principal Software Engineer',
      desc: 'Deep technical expertise, IC track, architecture leadership',
      color: 'from-primary-500 to-primary-600',
    },
    {
      icon: Award,
      title: 'Leadership Path',
      sub: 'Engineering Manager',
      desc: 'People management, team building, cross-functional leadership',
      color: 'from-secondary-500 to-secondary-600',
    },
  ];

  const actions = [
    { icon: BookOpen, label: 'Learn Terraform', sub: 'Closes biggest skill gap', color: 'text-primary-600 bg-primary-50' },
    { icon: Award, label: 'Take Leadership Assessment', sub: 'Boost Leadership score', color: 'text-secondary-600 bg-secondary-50' },
    { icon: Briefcase, label: 'View Related Opportunities', sub: '24 matching jobs', color: 'text-ai-600 bg-ai-50' },
  ];

  return (
    <div className="space-y-6">
      {/* Role flow */}
      <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-6">
          <Sparkles className="w-4 h-4 text-ai-500" />
          <h2 className="text-base font-semibold text-neutral-900">Your Career Trajectory</h2>
          <BetaBadge />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {roles.map((role, i) => (
            <div key={role.title} className="relative">
              <div className={`p-4 rounded-xl border-2 ${role.current ? 'border-primary-400 bg-primary-50' : 'border-neutral-200 bg-neutral-50'}`}>
                <div className="mb-3">
                  <p className="text-xs font-semibold text-neutral-400 uppercase tracking-wide mb-1">{role.subtitle}</p>
                  <h3 className="text-sm font-bold text-neutral-900 leading-tight">{role.title}</h3>
                  <p className="text-xs text-neutral-500 mt-1">{role.salary}</p>
                </div>
                <div className="mb-3">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-neutral-500">Readiness</span>
                    <span className="font-bold text-neutral-800">{role.readiness}%</span>
                  </div>
                  <ProgressBar
                    value={role.readiness}
                    color={role.current ? 'bg-primary-500' : role.readiness > 50 ? 'bg-ai-500' : 'bg-warning-500'}
                    height="h-1.5"
                  />
                </div>
                {role.missing.length > 0 && (
                  <div>
                    <p className="text-xs text-neutral-500 mb-1.5 font-semibold">Missing skills</p>
                    <div className="flex flex-wrap gap-1">
                      {role.missing.map((s) => (
                        <span key={s} className="px-1.5 py-0.5 bg-warning-100 text-warning-700 rounded text-xs">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              {i < roles.length - 1 && (
                <div className="hidden md:flex absolute top-1/2 -right-3 -translate-y-1/2 z-10">
                  <ChevronRight className="w-5 h-5 text-neutral-300" />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Path Options */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {paths.map((p) => {
          const Icon = p.icon;
          return (
            <div key={p.title} className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-sm flex items-start gap-4 hover:border-primary-300 transition-colors cursor-pointer">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${p.color} flex items-center justify-center shrink-0`}>
                <Icon className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-neutral-900">{p.title}</h3>
                <p className="text-xs text-primary-600 font-semibold mt-0.5">{p.sub}</p>
                <p className="text-xs text-neutral-500 mt-1">{p.desc}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Action Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {actions.map((a) => {
          const Icon = a.icon;
          return (
            <button key={a.label} className="bg-white border border-neutral-200 rounded-2xl p-4 shadow-sm flex items-center gap-3 hover:border-primary-300 hover:bg-neutral-50 transition-colors text-left">
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${a.color}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-neutral-900">{a.label}</p>
                <p className="text-xs text-neutral-400 mt-0.5">{a.sub}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-neutral-300 ml-auto shrink-0" />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function CandidateIntelligence() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900">Career Intelligence</h1>
          <p className="text-sm text-neutral-500 mt-1">
            Understand your competitive position and where your career can go.
          </p>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 bg-gradient-to-r from-ai-500 to-primary-500 rounded-xl shrink-0">
          <Sparkles className="w-4 h-4 text-white" />
          <span className="text-sm font-semibold text-white">AI-Powered</span>
        </div>
      </div>

      {/* 6 Module Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        <CareerStrengthCard />
        <CareerPathCard />
        <SkillGapCard />
        <SalaryCard />
        <MarketDemandCard />
        <CareerReadinessCard />
      </div>

      {/* Career Path Expanded */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-6 rounded-full bg-primary-500" />
          <h2 className="text-lg font-bold text-neutral-900">Career Path Details</h2>
        </div>
        <CareerPathExpanded />
      </div>
    </div>
  );
}
