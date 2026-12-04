import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Target,
  TrendingUp,
  Rocket,
  DollarSign,
  Users,
  Globe,
  Star,
  Bookmark,
  MapPin,
  SlidersHorizontal,
  Search,
  Sparkles,
  Zap,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  X,
} from 'lucide-react';

// ─── Category Config ───────────────────────────────────────────────────────────

const CATEGORIES = [
  {
    id: 'best',
    label: 'Best Matches',
    icon: Target,
    count: 23,
    description: 'Strongest current fit',
    pageTitle: 'Best Matches',
    pageDesc: 'Strongest current fit based on your profile',
  },
  {
    id: 'growth',
    label: 'Career Growth',
    icon: TrendingUp,
    count: 18,
    description: 'May improve long-term progression',
    pageTitle: 'Career Growth',
    pageDesc: 'Roles that accelerate your long-term career trajectory',
  },
  {
    id: 'stretch',
    label: 'Stretch Opportunities',
    icon: Rocket,
    count: 11,
    description: 'Realistic potential to grow into',
    pageTitle: 'Stretch Opportunities',
    pageDesc: 'Roles slightly beyond your current level — realistic with effort',
  },
  {
    id: 'salary',
    label: 'Higher Salary',
    icon: DollarSign,
    count: 9,
    description: 'Strong compensation improvement',
    pageTitle: 'Higher Salary',
    pageDesc: 'Opportunities offering significant compensation uplift',
  },
  {
    id: 'leadership',
    label: 'Leadership Roles',
    icon: Users,
    count: 7,
    description: 'Management & leadership track',
    pageTitle: 'Leadership Roles',
    pageDesc: 'Management and leadership track positions',
  },
  {
    id: 'remote',
    label: 'Remote Opportunities',
    icon: Globe,
    count: 31,
    description: 'Fully remote positions',
    pageTitle: 'Remote Opportunities',
    pageDesc: 'Fully remote positions worldwide',
  },
  {
    id: 'dream',
    label: 'Dream Roles',
    icon: Star,
    count: 4,
    description: 'Your aspirational career targets',
    pageTitle: 'Dream Roles',
    pageDesc: 'Your most aspirational career targets',
  },
  {
    id: 'saved',
    label: 'Saved Jobs',
    icon: Bookmark,
    count: 6,
    description: "Jobs you've bookmarked",
    pageTitle: 'Saved Jobs',
    pageDesc: 'Jobs you have bookmarked for later',
  },
];

// ─── Job Data ──────────────────────────────────────────────────────────────────

type BadgeKind = 'success' | 'warning' | 'ai' | 'secondary' | null;

interface Job {
  id: string;
  title: string;
  company: string;
  avatarBg: string;
  initials: string;
  location: string;
  workplace: 'Remote' | 'Hybrid' | 'Onsite';
  employmentType: string;
  salary?: string;
  matchPct: number;
  badge?: string;
  badgeKind?: BadgeKind;
  whyFits?: string[];
  whyHurts?: string[];
  skills: string[];
  postedAgo: string;
}

const JOBS_BY_CATEGORY: Record<string, Job[]> = {
  best: [
    {
      id: 'best-1',
      title: 'Staff Engineer — Platform',
      company: 'Linear',
      avatarBg: 'bg-indigo-500',
      initials: 'LI',
      location: 'Dubai, UAE',
      workplace: 'Hybrid',
      employmentType: 'Full-time',
      salary: 'AED 42,000–52,000/mo',
      matchPct: 94,
      badge: 'High Career Growth',
      badgeKind: 'success',
      whyFits: ['8/9 key skills match your current profile', 'Relevant fintech experience aligns strongly', 'Salary range is aligned with your target'],
      whyHurts: ['Distributed systems experience could be stronger'],
      skills: ['TypeScript', 'React', 'System Design'],
      postedAgo: '2 days ago',
    },
    {
      id: 'best-2',
      title: 'Senior Product Manager',
      company: 'Stripe',
      avatarBg: 'bg-violet-600',
      initials: 'ST',
      location: 'Dubai, UAE',
      workplace: 'Hybrid',
      employmentType: 'Full-time',
      salary: 'AED 38,000–48,000/mo',
      matchPct: 91,
      badge: 'High Career Growth',
      badgeKind: 'success',
      whyFits: ['7 years experience matches the requirement', 'Fintech background is highly relevant', 'Education requirement fully met'],
      whyHurts: ['Direct B2B product management exposure is limited'],
      skills: ['Product Strategy', 'TypeScript', 'APIs'],
      postedAgo: '3 days ago',
    },
    {
      id: 'best-3',
      title: 'Engineering Manager',
      company: 'Noon',
      avatarBg: 'bg-yellow-500',
      initials: 'NO',
      location: 'Dubai, UAE',
      workplace: 'Onsite',
      employmentType: 'Full-time',
      salary: 'AED 35,000–45,000/mo',
      matchPct: 88,
      badge: 'Leadership Track',
      badgeKind: 'secondary',
      whyFits: ['Tech lead experience maps to this role', 'Strong cross-functional collaboration history', 'React expertise valued by this team'],
      whyHurts: ['Managing teams of 10+ is new territory'],
      skills: ['React', 'Node.js', 'Team Leadership'],
      postedAgo: '5 days ago',
    },
    {
      id: 'best-4',
      title: 'Principal Frontend Engineer',
      company: 'Careem',
      avatarBg: 'bg-green-600',
      initials: 'CA',
      location: 'Remote',
      workplace: 'Remote',
      employmentType: 'Full-time',
      salary: 'AED 40,000–50,000/mo',
      matchPct: 86,
      whyFits: ['Frontend depth aligns with principal-level bar', 'Performance optimization track record noted', 'Remote-first culture fits your preference'],
      whyHurts: ['Mobile web experience is lighter than ideal'],
      skills: ['React', 'TypeScript', 'Performance'],
      postedAgo: '1 week ago',
    },
  ],
  growth: [
    {
      id: 'growth-1',
      title: 'Senior Staff Engineer',
      company: 'Figma',
      avatarBg: 'bg-pink-600',
      initials: 'FI',
      location: 'Remote',
      workplace: 'Remote',
      employmentType: 'Full-time',
      salary: 'AED 48,000–60,000/mo',
      matchPct: 87,
      badge: 'Fast career progression',
      badgeKind: 'success',
      whyFits: ['Strong principal-track trajectory', 'Design tooling experience is a differentiator', 'Open source contributions valued'],
      whyHurts: ['WebGL or canvas rendering experience thin'],
      skills: ['TypeScript', 'React', 'WebGL'],
      postedAgo: '2 days ago',
    },
    {
      id: 'growth-2',
      title: 'VP of Engineering',
      company: 'Series B Startup',
      avatarBg: 'bg-purple-600',
      initials: 'SB',
      location: 'Dubai, UAE',
      workplace: 'Hybrid',
      employmentType: 'Full-time',
      salary: 'AED 55,000–70,000/mo',
      matchPct: 82,
      badge: 'Step into VP track',
      badgeKind: 'success',
      whyFits: ['Engineering leadership experience is solid', 'Startup scaling background is directly relevant', 'Technical depth reassures founders'],
      whyHurts: ['VP-level budget ownership is a new challenge'],
      skills: ['Engineering Leadership', 'System Design', 'Hiring'],
      postedAgo: '4 days ago',
    },
    {
      id: 'growth-3',
      title: 'Head of Product',
      company: 'Talabat',
      avatarBg: 'bg-orange-500',
      initials: 'TA',
      location: 'Dubai, UAE',
      workplace: 'Onsite',
      employmentType: 'Full-time',
      salary: 'AED 45,000–58,000/mo',
      matchPct: 79,
      badge: 'Product leadership opportunity',
      badgeKind: 'success',
      whyFits: ['Consumer product background is relevant', 'Data-driven decision making valued here', 'Arabic market insight is a plus'],
      whyHurts: ['P&L ownership at this scale is new'],
      skills: ['Product Strategy', 'Growth', 'Analytics'],
      postedAgo: '6 days ago',
    },
  ],
  stretch: [
    {
      id: 'stretch-1',
      title: 'Principal Engineer',
      company: 'Shopify',
      avatarBg: 'bg-green-700',
      initials: 'SH',
      location: 'Remote',
      workplace: 'Remote',
      employmentType: 'Full-time',
      salary: 'AED 50,000–65,000/mo',
      matchPct: 72,
      badge: 'Missing: distributed systems depth',
      badgeKind: 'warning',
      whyFits: ['Frontend expertise at scale is a match', 'OSS work signals principal-level thinking'],
      whyHurts: ['Distributed systems depth is below bar'],
      skills: ['Ruby', 'React', 'Distributed Systems'],
      postedAgo: '3 days ago',
    },
    {
      id: 'stretch-2',
      title: 'CTO',
      company: 'Early-stage Startup',
      avatarBg: 'bg-red-600',
      initials: 'ES',
      location: 'Dubai, UAE',
      workplace: 'Onsite',
      employmentType: 'Full-time',
      salary: 'AED 45,000–60,000 + Equity',
      matchPct: 65,
      badge: 'Stretch: missing C-level experience',
      badgeKind: 'warning',
      whyFits: ['Technical breadth covers most needs', 'Startup experience is a strong signal'],
      whyHurts: ['No prior C-suite experience is a gap'],
      skills: ['Engineering Leadership', 'Architecture', 'Fundraising'],
      postedAgo: '1 week ago',
    },
    {
      id: 'stretch-3',
      title: 'Distinguished Engineer',
      company: 'Cloudflare',
      avatarBg: 'bg-orange-600',
      initials: 'CF',
      location: 'Remote',
      workplace: 'Remote',
      employmentType: 'Full-time',
      salary: 'AED 55,000–75,000/mo',
      matchPct: 68,
      badge: 'Stretch: edge computing gap',
      badgeKind: 'warning',
      whyFits: ['Network-level thinking is present', 'Performance optimization background relevant'],
      whyHurts: ['Edge computing and Rust experience are thin'],
      skills: ['Rust', 'Edge Computing', 'Networking'],
      postedAgo: '5 days ago',
    },
  ],
  salary: [],
  leadership: [],
  remote: [],
  dream: [
    {
      id: 'dream-1',
      title: 'Staff Engineer',
      company: 'OpenAI',
      avatarBg: 'bg-neutral-800',
      initials: 'OA',
      location: 'Remote',
      workplace: 'Remote',
      employmentType: 'Full-time',
      salary: '$300,000–$400,000/yr',
      matchPct: 61,
      badge: 'Dream Role',
      badgeKind: 'ai',
      whyFits: ['Exceptional frontend systems work noted', 'AI-adjacent experience is a differentiator'],
      whyHurts: ['ML systems depth is well below bar', 'PhD or equivalent research track preferred'],
      skills: ['Python', 'TypeScript', 'ML Systems'],
      postedAgo: '1 week ago',
    },
    {
      id: 'dream-2',
      title: 'Principal PM',
      company: 'Apple',
      avatarBg: 'bg-neutral-600',
      initials: 'AP',
      location: 'Cupertino / Remote',
      workplace: 'Hybrid',
      employmentType: 'Full-time',
      salary: '$250,000–$350,000/yr',
      matchPct: 58,
      badge: 'Dream Role',
      badgeKind: 'ai',
      whyFits: ['Consumer product instinct is strong', 'Hardware-software integration interest noted'],
      whyHurts: ['Apple requires deep hardware PM track record', 'Internal referral almost always required'],
      skills: ['Product Strategy', 'Consumer UX', 'Hardware'],
      postedAgo: '2 weeks ago',
    },
  ],
  saved: [],
};

// Populate salary, leadership, remote, saved with subsets for brevity
JOBS_BY_CATEGORY.salary = [
  { ...JOBS_BY_CATEGORY.best[3], id: 'sal-1', badge: 'AED 10K+ above market', badgeKind: 'success' },
  { ...JOBS_BY_CATEGORY.growth[0], id: 'sal-2', badge: 'Top 10% compensation', badgeKind: 'success' },
];
JOBS_BY_CATEGORY.leadership = [
  { ...JOBS_BY_CATEGORY.best[2], id: 'lead-1' },
  { ...JOBS_BY_CATEGORY.growth[1], id: 'lead-2' },
];
JOBS_BY_CATEGORY.remote = [
  { ...JOBS_BY_CATEGORY.best[3], id: 'rem-1' },
  { ...JOBS_BY_CATEGORY.growth[0], id: 'rem-2' },
  { ...JOBS_BY_CATEGORY.stretch[0], id: 'rem-3' },
  { ...JOBS_BY_CATEGORY.dream[0], id: 'rem-4' },
];

// ─── Helpers ───────────────────────────────────────────────────────────────────

function workplaceChipClass(workplace: string) {
  if (workplace === 'Remote') return 'bg-success-100 text-success-700';
  if (workplace === 'Hybrid') return 'bg-primary-100 text-primary-700';
  return 'bg-neutral-100 text-neutral-600';
}

function badgeClass(kind: BadgeKind) {
  if (kind === 'success') return 'bg-success-100 text-success-700';
  if (kind === 'warning') return 'bg-warning-100 text-warning-700';
  if (kind === 'ai') return 'bg-ai-100 text-ai-700';
  if (kind === 'secondary') return 'bg-secondary-100 text-secondary-600';
  return '';
}

const SKILL_COLORS = [
  'bg-primary-100 text-primary-700',
  'bg-secondary-100 text-secondary-600',
  'bg-ai-100 text-ai-700',
  'bg-success-100 text-success-700',
];

// ─── JobCard ───────────────────────────────────────────────────────────────────

function JobCard({
  job,
  expandedId,
  onToggleExpand,
  savedJobs,
  onToggleSave,
  onViewDetail,
}: {
  job: Job;
  expandedId: string | null;
  onToggleExpand: (id: string) => void;
  savedJobs: Set<string>;
  onToggleSave: (id: string) => void;
  onViewDetail: (id: string) => void;
}) {
  const isExpanded = expandedId === job.id;
  const isSaved = savedJobs.has(job.id);

  return (
    <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-5 flex flex-col gap-3 hover:shadow-md transition-shadow">
      {/* Top row */}
      <div className="flex items-start gap-3">
        <div
          className={`${job.avatarBg} w-11 h-11 rounded-xl shrink-0 flex items-center justify-center text-white text-sm font-bold`}
        >
          {job.initials}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-semibold text-neutral-900 leading-snug">{job.title}</h3>
          <p className="text-sm text-neutral-500 mt-0.5">{job.company}</p>
        </div>
        <button
          onClick={() => onToggleSave(job.id)}
          className={`p-1.5 rounded-lg transition-colors shrink-0 ${
            isSaved
              ? 'text-primary-600 bg-primary-50'
              : 'text-neutral-400 hover:text-primary-600 hover:bg-neutral-50'
          }`}
          aria-label={isSaved ? 'Unsave job' : 'Save job'}
        >
          <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-primary-600' : ''}`} />
        </button>
      </div>

      {/* Location + workplace + type chips */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="flex items-center gap-1 text-neutral-500">
          <MapPin className="w-3.5 h-3.5" />
          {job.location}
        </span>
        <span className={`px-2 py-0.5 rounded-full font-medium ${workplaceChipClass(job.workplace)}`}>
          {job.workplace}
        </span>
        <span className="px-2 py-0.5 rounded-full font-medium bg-neutral-100 text-neutral-600">
          {job.employmentType}
        </span>
        {job.salary && (
          <span className="px-2 py-0.5 rounded-full font-medium bg-success-50 text-success-700">
            {job.salary}
          </span>
        )}
      </div>

      {/* Match + badge row */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-bold text-white bg-gradient-to-r from-primary-600 to-primary-700 shadow-sm">
          {job.matchPct}% Match
        </span>
        {job.badge && job.badgeKind && (
          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${badgeClass(job.badgeKind)}`}>
            {job.badge}
          </span>
        )}
      </div>

      {/* Why this fits you — expandable */}
      {job.whyFits && job.whyFits.length > 0 && (
        <div className="border-t border-neutral-100 pt-3">
          <button
            onClick={() => onToggleExpand(job.id)}
            className="flex items-center gap-1.5 text-xs font-semibold text-primary-600 hover:text-primary-700 transition-colors"
          >
            Why this fits you
            {isExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          {isExpanded && (
            <div className="mt-2.5 flex flex-col gap-2">
              <div className="flex flex-col gap-1.5">
                {job.whyFits.map((point, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-neutral-700">
                    <CheckCircle2 className="w-3.5 h-3.5 text-success-600 mt-0.5 shrink-0" />
                    <span>{point}</span>
                  </div>
                ))}
              </div>
              {job.whyHurts && job.whyHurts.length > 0 && (
                <div className="mt-1 bg-warning-50 border border-warning-100 rounded-xl p-3 flex flex-col gap-1.5">
                  <p className="text-xs font-semibold text-warning-700 uppercase tracking-wide">
                    May hurt your chances
                  </p>
                  {job.whyHurts.map((point, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-warning-700">
                      <X className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                      <span>{point}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Skills */}
      <div className="flex flex-wrap gap-1.5">
        {job.skills.map((skill, i) => (
          <span
            key={skill}
            className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${SKILL_COLORS[i % SKILL_COLORS.length]}`}
          >
            {skill}
          </span>
        ))}
      </div>

      {/* Bottom row */}
      <div className="flex items-center justify-between pt-1 border-t border-neutral-100">
        <span className="text-xs text-neutral-400">Posted {job.postedAgo}</span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onViewDetail(job.id)}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-primary-200 text-primary-700 hover:bg-primary-50 transition-colors"
          >
            View Intelligence
          </button>
          <button
            onClick={() => onViewDetail(job.id)}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-primary-600 text-white hover:bg-primary-700 transition-colors"
          >
            Apply Now
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────

export function CandidateOpportunities() {
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] = useState('best');
  const [savedJobs, setSavedJobs] = useState<Set<string>>(new Set(['best-1', 'best-3']));
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const toggleSave = (id: string) => {
    setSavedJobs((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleExpand = (id: string) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const activeCat = CATEGORIES.find((c) => c.id === activeCategory) ?? CATEGORIES[0];

  let jobs: Job[] =
    activeCategory === 'saved'
      ? Object.values(JOBS_BY_CATEGORY)
          .flat()
          .filter((j) => savedJobs.has(j.id))
          .filter((j, idx, arr) => arr.findIndex((x) => x.id === j.id) === idx)
      : JOBS_BY_CATEGORY[activeCategory] ?? [];

  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    jobs = jobs.filter(
      (j) =>
        j.title.toLowerCase().includes(q) ||
        j.company.toLowerCase().includes(q) ||
        j.skills.some((s) => s.toLowerCase().includes(q))
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* ── LEFT SIDEBAR ──────────────────────────────────────────── */}
        <aside className="w-full lg:w-72 shrink-0 flex flex-col gap-1">
          <p className="text-xs font-semibold text-neutral-400 uppercase tracking-widest mb-2 px-1">
            Intelligent Categories
          </p>

          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`w-full text-left rounded-xl px-3 py-3 transition-colors flex items-start gap-3 group ${
                  isActive
                    ? 'bg-primary-50 border-l-4 border-primary-600 text-primary-700 font-semibold pl-2'
                    : 'hover:bg-neutral-50 text-neutral-600 border-l-4 border-transparent'
                }`}
              >
                <Icon
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    isActive ? 'text-primary-600' : 'text-neutral-400 group-hover:text-neutral-600'
                  }`}
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm truncate">{cat.label}</span>
                    <span
                      className={`text-xs font-semibold px-1.5 py-0.5 rounded-full shrink-0 ${
                        isActive
                          ? 'bg-primary-100 text-primary-700'
                          : 'bg-neutral-100 text-neutral-500'
                      }`}
                    >
                      {cat.id === 'saved' ? savedJobs.size : cat.count}
                    </span>
                  </div>
                  <p
                    className={`text-xs mt-0.5 truncate ${
                      isActive ? 'text-primary-600' : 'text-neutral-400'
                    }`}
                  >
                    {cat.description}
                  </p>
                </div>
              </button>
            );
          })}

          {/* AI Insight box */}
          <div className="mt-4 bg-ai-50 border border-ai-200 rounded-xl p-3 flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-ai-500 shrink-0" />
              <p className="text-xs font-semibold text-ai-700">
                AI continuously monitors 10,000+ roles for you
              </p>
            </div>
            <p className="text-xs text-ai-600 pl-5">Last updated: 2 minutes ago</p>
          </div>
        </aside>

        {/* ── MAIN CONTENT ──────────────────────────────────────────── */}
        <div className="flex-1 min-w-0 flex flex-col gap-5">
          {/* Top bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl font-bold text-neutral-900">{activeCat.pageTitle}</h1>
                <span className="text-xs font-semibold px-2 py-1 rounded-full bg-neutral-100 text-neutral-600">
                  {activeCategory === 'saved' ? savedJobs.size : activeCat.count} opportunities
                </span>
                {/* AI Apply badge */}
                <button className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-ai-50 text-ai-700 border border-ai-200 text-xs font-semibold hover:bg-ai-100 transition-colors">
                  <Zap className="w-3 h-3" />
                  AI Apply: ON
                </button>
              </div>
              <p className="text-sm text-neutral-500 mt-0.5">{activeCat.pageDesc}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search jobs..."
                  className="pl-9 pr-4 py-2 text-sm rounded-xl border border-neutral-200 bg-white focus:outline-none focus:ring-2 focus:ring-primary-200 focus:border-primary-400 transition w-52"
                />
              </div>
              <button className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-xl border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 transition-colors">
                <SlidersHorizontal className="w-4 h-4" />
                Filters
              </button>
            </div>
          </div>

          {/* Active filter chips */}
          {activeCategory !== 'saved' && (
            <div className="flex items-center gap-2 flex-wrap">
              {['UAE', 'Full-time', 'AED 30K+'].map((chip) => (
                <span
                  key={chip}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-primary-50 text-primary-700 border border-primary-200"
                >
                  {chip}
                  <X className="w-3 h-3 cursor-pointer hover:text-primary-900" />
                </span>
              ))}
            </div>
          )}

          {/* Job cards grid */}
          {jobs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Bookmark className="w-12 h-12 text-neutral-200 mb-4" />
              <h3 className="text-lg font-semibold text-neutral-900 mb-1">No jobs here yet</h3>
              <p className="text-sm text-neutral-500 max-w-xs">
                {activeCategory === 'saved'
                  ? 'Bookmark jobs from any category to save them here.'
                  : 'No jobs match your current filters.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
              {jobs.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  expandedId={expandedId}
                  onToggleExpand={toggleExpand}
                  savedJobs={savedJobs}
                  onToggleSave={toggleSave}
                  onViewDetail={(id) => navigate(`/candidate/opportunities/${id}`)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
