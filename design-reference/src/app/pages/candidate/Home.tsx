import { useState } from 'react';
import { useNavigate } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  Heart,
  ChevronDown,
  ChevronUp,
  TrendingUp,
  CheckCircle2,
  Circle,
  ArrowRight,
  MapPin,
  Building2,
  DollarSign,
  Clock,
  User,
  Star,
  Zap,
  Target,
  Award,
} from 'lucide-react';

// ─────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────

interface Job {
  id: number;
  title: string;
  company: string;
  location: string;
  workplace: 'Remote' | 'Hybrid' | 'On-site';
  salaryMin: string;
  salaryMax: string;
  match: number;
  postedDaysAgo: number;
  skills: string[];
  whyMatch: string;
}

interface Application {
  id: number;
  title: string;
  company: string;
  date: string;
  stage: 'Shortlisted' | 'Under Review' | 'Applied' | 'Rejected';
  initials: string;
  gradient: string;
}

// ─────────────────────────────────────────────
// Data
// ─────────────────────────────────────────────

const jobs: Job[] = [
  {
    id: 1,
    title: 'Senior Software Engineer',
    company: 'Stripe',
    location: 'San Francisco, CA',
    workplace: 'Remote',
    salaryMin: '$180k',
    salaryMax: '$240k',
    match: 92,
    postedDaysAgo: 3,
    skills: ['TypeScript', 'React', 'Node.js'],
    whyMatch:
      "Your 7 years of TypeScript and React experience closely aligns with this role. You've worked at a similar scale fintech company, and your Node.js background covers the backend requirements.",
  },
  {
    id: 2,
    title: 'Principal Engineer',
    company: 'Vercel',
    location: 'New York, NY',
    workplace: 'Remote',
    salaryMin: '$200k',
    salaryMax: '$280k',
    match: 88,
    postedDaysAgo: 1,
    skills: ['React', 'AWS', 'System Design'],
    whyMatch:
      'Strong React expertise and system design experience make you a great fit. AWS familiarity from your current role covers infrastructure requirements. Consider highlighting your architecture decisions.',
  },
  {
    id: 3,
    title: 'Staff Engineer',
    company: 'Linear',
    location: 'Remote',
    workplace: 'Remote',
    salaryMin: '$190k',
    salaryMax: '$260k',
    match: 79,
    postedDaysAgo: 5,
    skills: ['TypeScript', 'PostgreSQL', 'Kubernetes'],
    whyMatch:
      'Your TypeScript and PostgreSQL skills are a strong match. Adding Kubernetes certification or experience could push this match above 90%. Linear values product-minded engineers, which fits your profile.',
  },
];

const applications: Application[] = [
  {
    id: 1,
    title: 'Staff Engineer',
    company: 'Shopify',
    date: 'Jan 15',
    stage: 'Shortlisted',
    initials: 'SH',
    gradient: 'from-success-600 to-success-500',
  },
  {
    id: 2,
    title: 'Senior Engineer',
    company: 'Figma',
    date: 'Jan 10',
    stage: 'Under Review',
    initials: 'FG',
    gradient: 'from-primary-600 to-secondary-500',
  },
  {
    id: 3,
    title: 'Frontend Engineer',
    company: 'Notion',
    date: 'Dec 28',
    stage: 'Applied',
    initials: 'NO',
    gradient: 'from-neutral-700 to-neutral-600',
  },
];

// ─────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────

function matchBadgeStyle(match: number): string {
  if (match >= 90) return 'bg-success-600 text-white';
  if (match >= 85) return 'bg-primary-600 text-white';
  return 'bg-neutral-500 text-white';
}

function stageBadgeStyle(stage: Application['stage']): string {
  switch (stage) {
    case 'Shortlisted':
      return 'bg-success-100 text-success-700';
    case 'Under Review':
      return 'bg-primary-100 text-primary-700';
    case 'Applied':
      return 'bg-neutral-100 text-neutral-600';
    case 'Rejected':
      return 'bg-error-100 text-error-700';
  }
}

function postedLabel(days: number): string {
  if (days === 1) return '1 day ago';
  return `${days} days ago`;
}

// ─────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────

/** SVG circular progress ring */
function RingProgress({
  value,
  max = 100,
  size = 120,
  strokeWidth = 10,
  color,
}: {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  color: string;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(value / max, 1);
  const offset = circumference * (1 - progress);

  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        className="text-neutral-100"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        style={{ transition: 'stroke-dashoffset 0.6s ease' }}
      />
    </svg>
  );
}

/** Single job card inside Opportunities */
function JobCard({ job }: { job: Job }) {
  const [expanded, setExpanded] = useState(false);
  const [saved, setSaved] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="py-5 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          {/* Match badge */}
          <span
            className={`shrink-0 text-xs font-bold px-2 py-1 rounded-full ${matchBadgeStyle(job.match)}`}
          >
            {job.match}%
          </span>
          <div className="min-w-0">
            <h4 className="text-sm font-semibold text-neutral-900 truncate">{job.title}</h4>
            <div className="flex items-center gap-1.5 text-xs text-neutral-500 mt-0.5">
              <Building2 className="w-3 h-3 shrink-0" />
              <span>{job.company}</span>
              <span>·</span>
              <MapPin className="w-3 h-3 shrink-0" />
              <span>{job.location}</span>
            </div>
          </div>
        </div>

        {/* Workplace badge */}
        <span
          className={`shrink-0 text-xs font-medium px-2 py-0.5 rounded-full ${
            job.workplace === 'Remote'
              ? 'bg-success-100 text-success-700'
              : 'bg-neutral-100 text-neutral-600'
          }`}
        >
          {job.workplace}
        </span>
      </div>

      {/* Salary + posted */}
      <div className="flex items-center gap-3 mb-3 text-xs">
        <span className="flex items-center gap-1 text-success-700 font-medium">
          <DollarSign className="w-3 h-3" />
          {job.salaryMin}–{job.salaryMax}
        </span>
        <span className="flex items-center gap-1 text-neutral-400">
          <Clock className="w-3 h-3" />
          {postedLabel(job.postedDaysAgo)}
        </span>
      </div>

      {/* Skill chips */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        {job.skills.map((skill) => (
          <span
            key={skill}
            className="text-xs px-2 py-0.5 rounded-full bg-primary-100 text-primary-700 font-medium"
          >
            {skill}
          </span>
        ))}
      </div>

      {/* Why this matches you — collapsible */}
      <button
        onClick={() => setExpanded((v) => !v)}
        className="flex items-center gap-1 text-xs text-primary-600 font-medium hover:text-primary-800 transition-colors mb-2"
      >
        {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        Why this matches you
      </button>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="why"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <p className="text-xs text-neutral-600 bg-primary-50 rounded-lg p-3 mb-2 leading-relaxed">
              {job.whyMatch}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Actions */}
      <div className="flex items-center gap-2 mt-1">
        <button
          onClick={() => setSaved((v) => !v)}
          className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors ${
            saved
              ? 'border-error-300 text-error-600 bg-error-50'
              : 'border-neutral-200 text-neutral-500 hover:text-neutral-700 hover:bg-neutral-50'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-error-500 text-error-500' : ''}`} />
          {saved ? 'Saved' : 'Save'}
        </button>
        <button
          onClick={() => navigate('/candidate/opportunities')}
          className="flex items-center gap-1 text-xs font-semibold px-3 py-1.5 rounded-lg bg-primary-600 text-white hover:bg-primary-700 transition-colors"
        >
          Apply
          <ArrowRight className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Main export
// ─────────────────────────────────────────────

export function CandidateHome() {
  const navigate = useNavigate();

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">

      {/* ═══════════════════════════════════════
          HERO
      ═══════════════════════════════════════ */}
      <div className="bg-gradient-to-r from-primary-900 via-primary-800 to-secondary-900 rounded-2xl p-8 mb-6 text-white">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6">
          <div>
            <h1 className="text-3xl font-bold mb-1">Good morning, Sarah.</h1>
            <p className="text-primary-200 text-sm">Here's how your career is looking today.</p>

            {/* Stat pills */}
            <div className="flex flex-wrap gap-2 mt-5">
              {/* Profile Strength */}
              <div className="flex items-center gap-2 bg-warning-500/20 border border-warning-300/30 rounded-full px-3 py-1.5">
                <Star className="w-3.5 h-3.5 text-warning-300" />
                <span className="text-xs font-semibold text-warning-200">Profile Strength</span>
                <span className="text-xs font-bold text-warning-100">87%</span>
              </div>

              {/* Career Strength */}
              <div className="flex items-center gap-2 bg-ai-500/20 border border-ai-400/30 rounded-full px-3 py-1.5">
                <Zap className="w-3.5 h-3.5 text-ai-300" />
                <span className="text-xs font-semibold text-ai-200">Career Strength</span>
                <span className="text-xs font-bold text-ai-100">72/100</span>
                <span className="text-[10px] font-bold bg-ai-400/30 text-ai-200 px-1.5 py-0.5 rounded-full">
                  BETA
                </span>
              </div>

              {/* Open to Opportunities */}
              <div className="flex items-center gap-2 bg-success-500/20 border border-success-300/30 rounded-full px-3 py-1.5">
                <span className="w-2 h-2 rounded-full bg-success-400 animate-pulse" />
                <span className="text-xs font-semibold text-success-200">Open to Opportunities</span>
              </div>
            </div>
          </div>

          {/* Nudge */}
          <div className="sm:text-right">
            <button
              onClick={() => navigate('/candidate/profile')}
              className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 transition-colors border border-white/20 rounded-xl px-4 py-2.5 text-sm font-medium text-white"
            >
              Complete 2 actions to strengthen your profile
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ═══════════════════════════════════════
          TWO-COLUMN GRID
      ═══════════════════════════════════════ */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ─── LEFT COLUMN (col-span-2) ─── */}
        <div className="lg:col-span-2 flex flex-col gap-6">

          {/* ── Opportunities for You ── */}
          <div className="bg-white rounded-2xl shadow-sm border border-neutral-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-neutral-900">Opportunities for You</h2>
              <button
                onClick={() => navigate('/candidate/opportunities')}
                className="text-xs font-medium text-primary-600 hover:text-primary-800 flex items-center gap-1"
              >
                View All <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="divide-y divide-neutral-100">
              {jobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          </div>

          {/* ── Your Next Best Step ── */}
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-6">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-4 h-4 text-ai-600" />
              <h2 className="font-semibold text-neutral-900">Your Next Best Step</h2>
            </div>

            {/* Item 1 — highlighted */}
            <div className="bg-gradient-to-r from-primary-600 to-secondary-600 rounded-xl p-4 mb-3 text-white">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-semibold text-sm mb-1">Complete your career preferences</p>
                  <p className="text-xs text-primary-100">
                    Unlocks better job matching and AI recommendations
                  </p>
                </div>
                <button
                  onClick={() => navigate('/candidate/profile/edit')}
                  className="shrink-0 text-xs font-semibold text-white underline underline-offset-2 hover:text-primary-100 transition-colors whitespace-nowrap"
                >
                  Complete Now →
                </button>
              </div>
            </div>

            {/* Item 2 */}
            <div className="flex items-center gap-4 rounded-xl border border-neutral-200 p-4 mb-3">
              <div className="w-7 h-7 rounded-full bg-neutral-100 flex items-center justify-center shrink-0">
                <span className="text-xs font-bold text-neutral-600">2</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-neutral-900">Take a Python skill assessment</p>
                <p className="text-xs text-neutral-500 mt-0.5">Verify skills build recruiter trust</p>
              </div>
              <button
                onClick={() => navigate('/candidate/grow')}
                className="shrink-0 text-xs font-semibold text-primary-600 hover:text-primary-800 transition-colors"
              >
                Start →
              </button>
            </div>

            {/* Item 3 */}
            <div className="flex items-center gap-4 rounded-xl border border-neutral-200 p-4">
              <div className="w-7 h-7 rounded-full bg-neutral-100 flex items-center justify-center shrink-0">
                <span className="text-xs font-bold text-neutral-600">3</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-neutral-900">Apply to 92% match at Stripe</p>
                <p className="text-xs text-neutral-500 mt-0.5">High match, apply before it closes</p>
              </div>
              <button
                onClick={() => navigate('/candidate/opportunities')}
                className="shrink-0 text-xs font-semibold text-primary-600 hover:text-primary-800 transition-colors"
              >
                Review →
              </button>
            </div>
          </div>

          {/* ── Applications Summary ── */}
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-neutral-900">Applications</h2>
              <button
                onClick={() => navigate('/candidate/applications')}
                className="text-xs font-medium text-primary-600 hover:text-primary-800 flex items-center gap-1"
              >
                View All <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            {/* Status pills row */}
            <div className="flex flex-wrap gap-2 mb-5">
              <span className="text-xs px-3 py-1 rounded-full bg-neutral-100 text-neutral-600 font-medium">
                Applied · 3
              </span>
              <span className="text-xs px-3 py-1 rounded-full bg-primary-100 text-primary-700 font-medium">
                In Review · 2
              </span>
              <span className="text-xs px-3 py-1 rounded-full bg-ai-100 text-ai-700 font-medium">
                Interview · 1
              </span>
              <span className="text-xs px-3 py-1 rounded-full bg-neutral-100 text-neutral-400 font-medium">
                Offers · 0
              </span>
              <span className="text-xs px-3 py-1 rounded-full bg-error-100 text-error-700 font-medium">
                Rejected · 1
              </span>
            </div>

            {/* Recent rows */}
            <div className="flex flex-col gap-3">
              {applications.map((app) => (
                <div
                  key={app.id}
                  className="flex items-center gap-3 cursor-pointer group"
                  onClick={() => navigate('/candidate/applications')}
                >
                  <div
                    className={`w-9 h-9 rounded-xl bg-gradient-to-br ${app.gradient} flex items-center justify-center shrink-0`}
                  >
                    <span className="text-xs font-bold text-white">{app.initials}</span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-neutral-900 group-hover:text-primary-700 transition-colors truncate">
                      {app.title}
                    </p>
                    <p className="text-xs text-neutral-500">
                      {app.company} · {app.date}
                    </p>
                  </div>
                  <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${stageBadgeStyle(app.stage)}`}>
                    {app.stage}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ─── RIGHT COLUMN (col-span-1) ─── */}
        <div className="flex flex-col gap-6">

          {/* ── Profile Strength ── */}
          <div className="bg-white border border-neutral-200 rounded-2xl p-5">
            <h3 className="font-semibold text-neutral-900 mb-4">Profile Strength</h3>

            {/* Ring */}
            <div className="flex justify-center mb-4 relative">
              <RingProgress
                value={87}
                size={120}
                strokeWidth={10}
                color="var(--color-warning-500, #f59e0b)"
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-neutral-900">87%</span>
                <span className="text-xs text-neutral-500">Strength</span>
              </div>
            </div>

            {/* Improvement rows */}
            <div className="flex flex-col gap-2.5 mb-4">
              {[
                { done: false, label: 'Add Profile Photo', gain: '+2%' },
                { done: false, label: 'Add Certification', gain: '+3%' },
                { done: false, label: 'Add 3 Skills', gain: '+4%' },
                { done: true, label: 'Career Preferences', gain: 'done' },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-2.5 text-sm">
                  {item.done ? (
                    <CheckCircle2 className="w-4 h-4 text-success-500 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-neutral-300 shrink-0" />
                  )}
                  <span
                    className={`flex-1 text-xs ${
                      item.done ? 'line-through text-neutral-400' : 'text-neutral-700'
                    }`}
                  >
                    {item.label}
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      item.done ? 'text-success-600' : 'text-warning-600'
                    }`}
                  >
                    {item.gain}
                  </span>
                </div>
              ))}
            </div>

            <button
              onClick={() => navigate('/candidate/profile')}
              className="text-xs font-medium text-primary-600 hover:text-primary-800 flex items-center gap-1 transition-colors"
            >
              Edit Profile <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          {/* ── Career Strength ── */}
          <div className="bg-white border border-neutral-200 rounded-2xl p-5">
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-semibold text-neutral-900">Career Strength</h3>
              <span className="text-[10px] font-bold bg-ai-100 text-ai-700 px-2 py-0.5 rounded-full">
                BETA
              </span>
            </div>

            {/* Score */}
            <div className="flex items-end gap-2 mb-1">
              <span className="text-4xl font-bold text-neutral-900">72</span>
              <span className="text-lg text-neutral-400 pb-1">/ 100</span>
            </div>
            <div className="flex items-center gap-1 text-success-600 text-xs font-medium mb-4">
              <TrendingUp className="w-3.5 h-3.5" />
              +4 this month
            </div>

            {/* Mini progress bars */}
            <div className="flex flex-col gap-3">
              {[
                { label: 'Experience', value: 85, colorClass: 'bg-primary-500' },
                { label: 'Skills', value: 70, colorClass: 'bg-secondary-500' },
                { label: 'Market Demand', value: 65, colorClass: 'bg-ai-500' },
                { label: 'Qualifications', value: 78, colorClass: 'bg-success-500' },
                { label: 'Career Progression', value: 60, colorClass: 'bg-warning-500' },
              ].map((bar) => (
                <div key={bar.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-neutral-600">{bar.label}</span>
                    <span className="font-semibold text-neutral-700">{bar.value}%</span>
                  </div>
                  <div className="h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${bar.colorClass}`}
                      style={{ width: `${bar.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <p className="text-[10px] text-neutral-400 mt-4 leading-relaxed">
              Powered by CareerAI Intelligence · Beta
            </p>
          </div>

          {/* ── Career Snapshot ── */}
          <div className="bg-white border border-neutral-200 rounded-2xl p-5">
            {/* Avatar + name */}
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-500 to-secondary-500 flex items-center justify-center shrink-0">
                <span className="text-sm font-bold text-white">SC</span>
              </div>
              <div>
                <p className="font-semibold text-neutral-900">Sarah Chen</p>
                <p className="text-xs text-neutral-500">Senior Software Engineer</p>
              </div>
            </div>

            {/* Key-value list */}
            <div className="flex flex-col gap-2 mb-4 text-xs">
              {[
                { label: 'Current Company', value: 'Stripe' },
                { label: 'Location', value: 'SF, CA' },
                { label: 'Experience', value: '7 years' },
                { label: 'Preferred Role', value: 'Principal Engineer' },
                { label: 'Location Pref', value: 'Remote' },
              ].map((item) => (
                <div key={item.label} className="flex justify-between">
                  <span className="text-neutral-500">{item.label}</span>
                  <span className="font-medium text-neutral-800">{item.value}</span>
                </div>
              ))}
            </div>

            {/* Open to opps pill */}
            <div className="flex items-center gap-1.5 mb-4 bg-success-50 border border-success-200 rounded-full px-3 py-1.5 w-fit">
              <span className="w-2 h-2 rounded-full bg-success-500 animate-pulse" />
              <span className="text-xs font-medium text-success-700">Open to Opportunities</span>
            </div>

            {/* Links */}
            <div className="flex flex-col gap-1.5">
              {[
                { label: 'Edit Career Profile', path: '/candidate/profile' },
                { label: 'Update Preferences', path: '/candidate/profile/edit' },
                { label: 'View Resume', path: '/candidate/resume' },
              ].map((link) => (
                <button
                  key={link.label}
                  onClick={() => navigate(link.path)}
                  className="text-xs font-medium text-primary-600 hover:text-primary-800 flex items-center gap-1 transition-colors text-left"
                >
                  <ArrowRight className="w-3 h-3 shrink-0" />
                  {link.label}
                </button>
              ))}
            </div>
          </div>

          {/* ── AI Career Assistant ── */}
          <div className="bg-gradient-to-br from-ai-50 to-primary-50 border border-ai-200 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="w-4 h-4 text-ai-600" />
              <span className="font-semibold text-neutral-900 text-sm">AI Career Assistant</span>
              <span className="text-[10px] font-bold bg-ai-100 text-ai-700 px-2 py-0.5 rounded-full">
                Beta
              </span>
            </div>

            <p className="text-xs text-neutral-600 mb-4 leading-relaxed">
              I found 3 opportunities worth your attention today.
            </p>

            {/* Quick prompt chips */}
            <div className="flex flex-wrap gap-2 mb-4">
              {[
                'What should I improve?',
                'Which jobs fit me?',
                'What skill?',
                'How competitive?',
              ].map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => navigate('/candidate/assistant')}
                  className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-ai-100 text-ai-700 hover:bg-ai-200 transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <button
              onClick={() => navigate('/candidate/assistant')}
              className="w-full flex items-center justify-center gap-2 bg-ai-600 text-white text-sm font-semibold rounded-xl px-4 py-2.5 hover:bg-ai-700 transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              Chat with AI →
            </button>
          </div>

          {/* ── Career Journey ── */}
          <div className="bg-white border border-neutral-200 rounded-2xl p-5">
            <h3 className="font-semibold text-neutral-900 mb-4">Career Journey</h3>

            <div className="flex flex-col gap-0">
              {[
                { done: true, label: 'Account Created', date: 'Jan 2026', active: false },
                { done: true, label: 'Resume Uploaded', date: 'Jan 2026', active: false },
                { done: true, label: 'Career Profile Completed', date: 'Jan 2026', active: false },
                { done: true, label: 'First Application', date: 'Jan 2026', active: true },
                { done: false, label: 'First Skill Verified', date: 'Upcoming', active: false },
              ].map((step, i, arr) => (
                <div key={i} className="flex gap-3">
                  {/* Timeline indicator */}
                  <div className="flex flex-col items-center">
                    {step.done && !step.active ? (
                      <div className="w-4 h-4 rounded-full bg-success-500 flex items-center justify-center shrink-0 mt-0.5">
                        <CheckCircle2 className="w-3 h-3 text-white" />
                      </div>
                    ) : step.active ? (
                      <div className="w-4 h-4 rounded-full bg-primary-500 shrink-0 mt-0.5 animate-pulse" />
                    ) : (
                      <div className="w-4 h-4 rounded-full border-2 border-neutral-200 shrink-0 mt-0.5" />
                    )}
                    {i < arr.length - 1 && (
                      <div className="w-px flex-1 bg-neutral-100 my-1" />
                    )}
                  </div>

                  {/* Content */}
                  <div className="pb-4">
                    <p
                      className={`text-xs font-semibold ${
                        step.active
                          ? 'text-primary-700'
                          : step.done
                          ? 'text-neutral-800'
                          : 'text-neutral-400'
                      }`}
                    >
                      {step.label}
                    </p>
                    <p
                      className={`text-[11px] mt-0.5 ${
                        step.done ? 'text-neutral-400' : 'text-neutral-300'
                      }`}
                    >
                      {step.date}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ── Skill Gap Snapshot ── */}
          <div className="bg-white border border-neutral-200 rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <h3 className="font-semibold text-neutral-900 text-sm">
                Skills That Could Unlock More Opportunities
              </h3>
              <span className="text-[10px] font-bold bg-ai-100 text-ai-700 px-2 py-0.5 rounded-full shrink-0">
                Beta
              </span>
            </div>

            <div className="flex flex-col gap-4">
              {/* AWS */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <Target className="w-3.5 h-3.5 text-ai-600 shrink-0" />
                    <span className="text-sm font-semibold text-neutral-900">AWS</span>
                  </div>
                  <p className="text-xs text-neutral-500">37% of your target roles require this</p>
                </div>
                <button
                  onClick={() => navigate('/candidate/grow')}
                  className="shrink-0 text-xs font-semibold px-2.5 py-1 rounded-lg bg-primary-600 text-white hover:bg-primary-700 transition-colors"
                >
                  Add to Profile
                </button>
              </div>

              <div className="border-t border-neutral-100" />

              {/* Terraform */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <Target className="w-3.5 h-3.5 text-ai-600 shrink-0" />
                    <span className="text-sm font-semibold text-neutral-900">Terraform</span>
                  </div>
                  <p className="text-xs text-neutral-500">14 more opportunities unlocked</p>
                </div>
                <button
                  onClick={() => navigate('/candidate/grow')}
                  className="shrink-0 text-xs font-semibold px-2.5 py-1 rounded-lg bg-primary-600 text-white hover:bg-primary-700 transition-colors"
                >
                  Add to Profile
                </button>
              </div>

              <div className="border-t border-neutral-100" />

              {/* Go */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <Award className="w-3.5 h-3.5 text-warning-500 shrink-0" />
                    <span className="text-sm font-semibold text-neutral-900">Go</span>
                  </div>
                  <p className="text-xs text-neutral-500">Assessment recommended</p>
                </div>
                <button
                  onClick={() => navigate('/candidate/grow')}
                  className="shrink-0 text-xs font-semibold px-2.5 py-1 rounded-lg border border-primary-300 text-primary-600 hover:bg-primary-50 transition-colors"
                >
                  Take Assessment
                </button>
              </div>
            </div>
          </div>

        </div>
        {/* end right column */}
      </div>
      {/* end grid */}

      {/* Advanced AI Tools strip */}
      <div className="mt-10 border-t border-neutral-100 pt-8">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-4 h-4 text-ai-500" />
          <span className="text-sm font-bold text-neutral-800">Advanced AI Tools</span>
        </div>
        <div className="flex flex-wrap gap-3">
          {[
            { label: 'Promotion Readiness', route: '/candidate/promotion', emoji: '🏆' },
            { label: 'Growth Mode', route: '/candidate/growth-mode', emoji: '🚀' },
            { label: 'Offer Analyzer', route: '/candidate/offer-analyzer', emoji: '📊' },
            { label: 'AI Trust Center', route: '/candidate/ai-trust', emoji: '🛡️' },
            { label: 'Career Evidence', route: '/candidate/career-evidence', emoji: '📋' },
          ].map(({ label, route, emoji }) => (
            <button
              key={route}
              onClick={() => navigate(route)}
              className="flex items-center gap-2 px-4 py-2 bg-white border border-neutral-200 rounded-full text-sm text-neutral-700 font-medium hover:border-primary-300 hover:text-primary-700 hover:bg-primary-50 transition-all shadow-sm"
            >
              <span>{emoji}</span>
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
