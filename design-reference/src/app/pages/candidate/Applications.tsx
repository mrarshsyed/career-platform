import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Zap,
  Sparkles,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Clock,
  ExternalLink,
  Trash2,
  FileText,
  Video,
  Calendar,
  MapPin,
  DollarSign,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';

// ─── Journey Stages ────────────────────────────────────────────────────────────

const FULL_STAGES = [
  'Applied',
  'Profile Viewed',
  'Shortlisted',
  'Assessment',
  'Interview',
  'Final Interview',
  'Offer',
];

const NOON_STAGES = [
  'Applied',
  'Profile Viewed',
  'Under Review',
  'Shortlist',
  'Assessment',
  'Interview',
  'Offer',
];

const CAREEM_STAGES = [
  'Applied',
  'Profile Viewed',
  'Shortlist',
  'Assessment',
  'Interview',
  'Offer',
];

const SHOPIFY_STAGES = [
  'Applied',
  'Profile Viewed',
  'Shortlisted',
  'Assessment',
  'Interview',
  'Offer',
];

// ─── Data ─────────────────────────────────────────────────────────────────────

const ACTIVE_APPS = [
  {
    id: 'linear-staff',
    title: 'Staff Engineer',
    company: 'Linear',
    location: 'Remote',
    avatarColor: 'bg-primary-600',
    currentStage: 'Interview',
    stageColor: 'bg-success-100 text-success-700 border border-success-200',
    matchScore: 94,
    source: 'me',
    daysAgo: 18,
    appliedDate: 'Aug 12',
    stages: FULL_STAGES,
    completedStages: [
      { name: 'Applied', date: 'Aug 12' },
      { name: 'Profile Viewed', date: 'Aug 13' },
      { name: 'Shortlisted', date: 'Aug 15' },
      { name: 'Assessment', date: 'Aug 17', note: 'Completed 86%' },
    ],
    currentStageIndex: 4,
    salary: '$180k – $220k',
    aiRecommendation:
      'Your interview is in 2 days. I recommend a 20-minute role-specific practice session focusing on system design.',
    aiCta: 'Prepare Now',
  },
  {
    id: 'stripe-pm',
    title: 'Senior Product Manager',
    company: 'Stripe',
    location: 'San Francisco, CA',
    avatarColor: 'bg-ai-600',
    currentStage: 'Shortlisted',
    stageColor: 'bg-primary-100 text-primary-700 border border-primary-200',
    matchScore: 91,
    source: 'ai',
    daysAgo: 16,
    appliedDate: 'Aug 14',
    stages: FULL_STAGES,
    completedStages: [
      { name: 'Applied', date: 'Aug 14' },
      { name: 'Profile Viewed', date: 'Aug 15' },
      { name: 'Shortlisted', date: 'Aug 18' },
    ],
    currentStageIndex: 2,
    salary: '$160k – $200k',
    aiRecommendation:
      'Your profile has been shortlisted. Complete the Product Strategy assessment to strengthen your position.',
    aiCta: 'Take Assessment',
  },
  {
    id: 'noon-em',
    title: 'Engineering Manager',
    company: 'Noon',
    location: 'Dubai, UAE',
    avatarColor: 'bg-warning-500',
    currentStage: 'Under Review',
    stageColor: 'bg-neutral-100 text-neutral-600 border border-neutral-200',
    matchScore: 88,
    source: 'me',
    daysAgo: 14,
    appliedDate: 'Aug 16',
    stages: NOON_STAGES,
    completedStages: [
      { name: 'Applied', date: 'Aug 16' },
      { name: 'Profile Viewed', date: 'Aug 17' },
    ],
    currentStageIndex: 2,
    salary: '$120k – $150k',
    aiRecommendation:
      'Application is under review. Average review time for this company is 5–7 days.',
    aiCta: null,
  },
  {
    id: 'careem-fe',
    title: 'Principal Frontend Engineer',
    company: 'Careem',
    location: 'Dubai, UAE',
    avatarColor: 'bg-success-600',
    currentStage: 'Applied',
    stageColor: 'bg-neutral-100 text-neutral-400 border border-neutral-200',
    matchScore: 86,
    source: 'me',
    daysAgo: 12,
    appliedDate: 'Aug 18',
    stages: CAREEM_STAGES,
    completedStages: [{ name: 'Applied', date: 'Aug 18' }],
    currentStageIndex: 0,
    salary: '$100k – $130k',
    aiRecommendation:
      'Application submitted. Optimize your resume for this role to improve shortlisting chances.',
    aiCta: 'Optimize Resume',
  },
];

const AI_APPS = [
  {
    id: 'shopify-platform',
    title: 'Platform Engineer',
    company: 'Shopify',
    location: 'Remote',
    avatarColor: 'bg-success-500',
    currentStage: 'Profile Viewed',
    stageColor: 'bg-primary-100 text-primary-700 border border-primary-200',
    matchScore: 89,
    source: 'ai',
    daysAgo: 13,
    appliedDate: 'Aug 17',
    stages: SHOPIFY_STAGES,
    completedStages: [
      { name: 'Applied', date: 'Aug 17' },
      { name: 'Profile Viewed', date: 'Aug 18' },
    ],
    currentStageIndex: 1,
    salary: '$150k – $190k',
    aiReasoning:
      'I applied because you matched 89% of requirements and salary band aligned with your target.',
    aiConfidence: 89,
    aiRecommendation:
      'Profile is being viewed by the recruiter. Keep your profile updated for best results.',
    aiCta: null,
  },
  {
    id: 'figma-swe',
    title: 'Senior Software Engineer',
    company: 'Figma',
    location: 'New York, NY',
    avatarColor: 'bg-error-500',
    currentStage: 'Applied',
    stageColor: 'bg-neutral-100 text-neutral-400 border border-neutral-200',
    matchScore: 91,
    source: 'ai',
    daysAgo: 11,
    appliedDate: 'Aug 19',
    stages: FULL_STAGES,
    completedStages: [{ name: 'Applied', date: 'Aug 19' }],
    currentStageIndex: 0,
    salary: '$170k – $210k',
    aiReasoning:
      'Applied due to 91% match and your stated preference for design-tool companies.',
    aiConfidence: 91,
    aiRecommendation:
      'Application submitted. Figma is actively hiring — response expected within 5 business days.',
    aiCta: null,
  },
];

const INTERVIEW_APP = ACTIVE_APPS[0];

const ARCHIVED_APPS = [
  {
    id: 'revolut-de',
    title: 'Senior Data Engineer',
    company: 'Revolut',
    location: 'London, UK',
    avatarColor: 'bg-neutral-400',
    currentStage: 'Unsuccessful',
    matchScore: 79,
    source: 'me',
    daysAgo: 40,
    appliedDate: 'Jul 21',
    note: 'The hiring team decided not to move forward. Consider improving your data engineering skills.',
  },
];

// ─── Tab config ───────────────────────────────────────────────────────────────

const TABS = [
  { id: 'active', label: 'Active', count: 4 },
  { id: 'byMe', label: 'Applied by Me', count: 3 },
  { id: 'byAI', label: 'Applied by AI', count: 2 },
  { id: 'interviews', label: 'Interviews', count: 1 },
  { id: 'offers', label: 'Offers', count: 0 },
  { id: 'archived', label: 'Archived', count: 1 },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getInitials(company) {
  return company.slice(0, 2).toUpperCase();
}

function MatchBadge({ score }) {
  const color =
    score >= 90
      ? 'bg-success-100 text-success-700'
      : score >= 85
      ? 'bg-primary-100 text-primary-700'
      : 'bg-neutral-100 text-neutral-600';
  return (
    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${color}`}>
      {score}% match
    </span>
  );
}

// ─── Journey Stepper ──────────────────────────────────────────────────────────

function JourneyStepper({ stages, completedStages, currentStageIndex }) {
  return (
    <div className="flex items-start w-full gap-0 overflow-x-auto pb-1">
      {stages.map((stage, i) => {
        const completedEntry = completedStages.find((c) => c.name === stage);
        const isCompleted = completedEntry !== undefined && i < currentStageIndex;
        const isCurrent = i === currentStageIndex;
        const isUpcoming = i > currentStageIndex;
        const isLast = i === stages.length - 1;

        return (
          <div key={stage} className="flex items-start flex-1 min-w-0">
            <div className="flex flex-col items-center gap-1 flex-shrink-0">
              {/* Circle */}
              {isCompleted && (
                <div className="w-4 h-4 rounded-full bg-success-500 flex items-center justify-center">
                  <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
              )}
              {isCurrent && (
                <div className="relative w-4 h-4 flex items-center justify-center">
                  <div className="absolute inset-0 rounded-full bg-primary-300 animate-ping opacity-70" />
                  <div className="relative w-4 h-4 rounded-full bg-primary-600" />
                </div>
              )}
              {isUpcoming && (
                <div className="w-4 h-4 rounded-full border-2 border-neutral-200 bg-white" />
              )}
              {/* Label */}
              <span
                className={`text-[9px] font-medium leading-tight text-center max-w-[52px] ${
                  isCompleted
                    ? 'text-success-600'
                    : isCurrent
                    ? 'text-primary-700'
                    : 'text-neutral-300'
                }`}
              >
                {stage}
              </span>
              {/* Date */}
              {completedEntry && i < currentStageIndex && (
                <span className="text-[8px] text-neutral-400 leading-tight text-center">
                  {completedEntry.date}
                  {completedEntry.note ? ` · ${completedEntry.note}` : ''}
                </span>
              )}
            </div>
            {/* Connector */}
            {!isLast && (
              <div
                className={`h-px flex-1 mt-2 mx-0.5 ${
                  i < currentStageIndex ? 'bg-success-300' : 'bg-neutral-200'
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── AI Next Step Card ────────────────────────────────────────────────────────

function AiNextStep({ text, cta }: { text: string; cta: string | null }) {
  const navigate = useNavigate();

  function ctaRoute(label: string): string {
    if (label === 'Prepare Now') return '/candidate/interview';
    if (label === 'Take Assessment') return '/candidate/grow';
    if (label === 'Optimize Resume') return '/candidate/resume';
    return '/candidate/assistant';
  }

  return (
    <div className="bg-ai-50 border border-ai-200 rounded-xl p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Sparkles className="w-4 h-4 text-ai-600 shrink-0" />
        <span className="text-xs font-bold text-ai-700 uppercase tracking-wide">AI Recommends</span>
      </div>
      <p className="text-sm text-ai-700 leading-relaxed">{text}</p>
      {cta && (
        <button
          onClick={() => navigate(ctaRoute(cta))}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg bg-ai-600 text-white hover:bg-ai-700 transition-colors"
        >
          {cta}
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}

// ─── Expanded Detail View ─────────────────────────────────────────────────────

function ExpandedDetail({ app }: { app: typeof ACTIVE_APPS[0] & { aiReasoning?: string; aiConfidence?: number } }) {
  const navigate = useNavigate();
  const isAiApp = app.source === 'ai';
  return (
    <div className="mt-4 pt-4 border-t border-neutral-100 space-y-4">
      {/* Full timeline with descriptions */}
      <div>
        <h4 className="text-xs font-bold text-neutral-500 uppercase tracking-wide mb-3">
          Application Journey
        </h4>
        <div className="space-y-2.5">
          {app.stages.map((stage, i) => {
            const completed = app.completedStages.find((c) => c.name === stage);
            const isCurrent = i === app.currentStageIndex;
            const isUpcoming = i > app.currentStageIndex;
            return (
              <div key={stage} className="flex items-start gap-3">
                <div className="shrink-0 mt-0.5">
                  {completed && i < app.currentStageIndex ? (
                    <CheckCircle2 className="w-4 h-4 text-success-500" />
                  ) : isCurrent ? (
                    <div className="relative w-4 h-4 flex items-center justify-center">
                      <div className="absolute inset-0 rounded-full bg-primary-200 animate-ping opacity-60" />
                      <div className="relative w-4 h-4 rounded-full bg-primary-600" />
                    </div>
                  ) : (
                    <div className="w-4 h-4 rounded-full border-2 border-neutral-200" />
                  )}
                </div>
                <div>
                  <span
                    className={`text-sm font-semibold ${
                      isCurrent
                        ? 'text-primary-700'
                        : isUpcoming
                        ? 'text-neutral-300'
                        : 'text-neutral-800'
                    }`}
                  >
                    {stage}
                  </span>
                  {completed && completed.date && i < app.currentStageIndex && (
                    <span className="text-xs text-neutral-400 ml-2">
                      {completed.date}
                      {completed.note ? ` · ${completed.note}` : ''}
                    </span>
                  )}
                  {isCurrent && (
                    <span className="text-xs text-primary-500 ml-2">Current stage</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* AI Reasoning (for AI apps) */}
      {isAiApp && app.aiReasoning && (
        <div className="bg-ai-50 border border-ai-200 rounded-xl p-4 space-y-2">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-ai-600 shrink-0" />
            <span className="text-xs font-bold text-ai-700 uppercase tracking-wide">
              Why AI Applied
            </span>
            <span className="ml-auto text-xs font-bold text-ai-600">
              {app.aiConfidence}% confidence
            </span>
          </div>
          <p className="text-sm text-ai-700">{app.aiReasoning}</p>
        </div>
      )}

      {/* AI Next Step */}
      <AiNextStep text={app.aiRecommendation} cta={app.aiCta} />

      {/* Scores row */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-neutral-50 rounded-xl p-3 text-center">
          <p className="text-2xl font-bold text-primary-600">{app.matchScore}%</p>
          <p className="text-xs text-neutral-500 mt-0.5">Match Score</p>
        </div>
        <div className="bg-neutral-50 rounded-xl p-3 text-center">
          <p className="text-2xl font-bold text-success-600">
            {Math.round(app.matchScore * 0.95)}%
          </p>
          <p className="text-xs text-neutral-500 mt-0.5">Opportunity Readiness</p>
        </div>
      </div>

      {/* Key facts */}
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div className="flex items-center gap-2 text-neutral-600">
          <DollarSign className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
          <span className="truncate">{app.salary}</span>
        </div>
        <div className="flex items-center gap-2 text-neutral-600">
          <MapPin className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
          <span className="truncate">{app.location}</span>
        </div>
        <div className="flex items-center gap-2 text-neutral-600">
          <Calendar className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
          <span>Applied {app.appliedDate}</span>
        </div>
        <div className="flex items-center gap-2 text-neutral-600">
          {app.source === 'ai' ? (
            <Zap className="w-3.5 h-3.5 text-ai-500 shrink-0" />
          ) : (
            <FileText className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
          )}
          <span>{app.source === 'ai' ? 'Applied by AI' : 'Applied by Me'}</span>
        </div>
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap gap-2 pt-1">
        <button
          onClick={() => navigate('/candidate/opportunities')}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50 transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          View Job
        </button>
        {(app.currentStage === 'Interview' || app.currentStage === 'Final Interview') ? (
          <button
            onClick={() => navigate('/candidate/interview')}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-primary-600 text-white hover:bg-primary-700 transition-colors"
          >
            <Video className="w-3.5 h-3.5" />
            Prepare for Interview
          </button>
        ) : null}
        <button className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-error-200 text-error-600 hover:bg-error-50 transition-colors">
          <Trash2 className="w-3.5 h-3.5" />
          Withdraw Application
        </button>
      </div>
    </div>
  );
}

// ─── Application Card ─────────────────────────────────────────────────────────

function AppCard({ app, expanded, onToggle }) {
  const navigate = useNavigate();
  return (
    <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-5 transition-shadow hover:shadow-md">
      {/* Summary row */}
      <div className="flex items-start gap-4">
        {/* Avatar */}
        <div
          className={`w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-sm shrink-0 ${app.avatarColor}`}
        >
          {getInitials(app.company)}
        </div>

        {/* Main info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 flex-wrap">
            <div className="min-w-0">
              <h3 className="font-semibold text-neutral-900 text-base leading-tight">{app.title}</h3>
              <p className="text-sm text-neutral-500 mt-0.5 flex items-center gap-1 flex-wrap">
                <span>{app.company}</span>
                <span className="text-neutral-300">·</span>
                <span className="flex items-center gap-0.5">
                  <MapPin className="w-3 h-3" />
                  {app.location}
                </span>
              </p>
            </div>

            {/* Right cluster */}
            <div className="flex flex-col items-end gap-1.5 shrink-0">
              <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${app.stageColor}`}>
                {app.currentStage}
              </span>
              <MatchBadge score={app.matchScore} />
            </div>
          </div>

          {/* Source + days */}
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            {app.source === 'ai' ? (
              <span className="flex items-center gap-1 text-xs font-medium px-2 py-0.5 bg-ai-50 text-ai-600 border border-ai-200 rounded-full">
                <Zap className="w-3 h-3" />
                Applied by AI
              </span>
            ) : (
              <span className="text-xs font-medium px-2 py-0.5 bg-neutral-100 text-neutral-600 rounded-full">
                Applied by Me
              </span>
            )}
            <span className="text-xs text-neutral-400">{app.daysAgo} days ago</span>
          </div>
        </div>
      </div>

      {/* Journey stepper */}
      <div className="mt-4">
        <JourneyStepper
          stages={app.stages}
          completedStages={app.completedStages}
          currentStageIndex={app.currentStageIndex}
        />
      </div>

      {/* Expand toggle + AI Insights */}
      <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs text-neutral-400">
            {app.completedStages.length} of {app.stages.length} stages
          </span>
          <button
            onClick={() => navigate('/candidate/ai-apply')}
            className="flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-ai-50 text-ai-600 border border-ai-200 hover:bg-ai-100 transition-colors"
          >
            <Sparkles className="w-3 h-3" /> AI Insights
          </button>
        </div>
        <button
          onClick={onToggle}
          className="flex items-center gap-1 text-sm font-semibold text-primary-600 hover:text-primary-700 transition-colors"
        >
          {expanded ? (
            <>Less detail <ChevronUp className="w-4 h-4" /></>
          ) : (
            <>More detail <ChevronDown className="w-4 h-4" /></>
          )}
        </button>
      </div>

      {/* Expanded section */}
      {expanded && <ExpandedDetail app={app} />}
    </div>
  );
}

// ─── Interviews Tab ───────────────────────────────────────────────────────────

const PREP_CHECKLIST = [
  { label: 'Review system design fundamentals', done: true },
  { label: "Study Linear's engineering blog", done: true },
  { label: 'Prepare behavioral STAR stories', done: false },
  { label: 'Practice live coding (LeetCode medium)', done: false },
  { label: 'Prepare questions to ask interviewer', done: false },
];

function InterviewsTab() {
  const navigate = useNavigate();
  const [checklist, setChecklist] = useState(PREP_CHECKLIST);

  function toggle(i) {
    setChecklist((prev) =>
      prev.map((item, idx) => (idx === i ? { ...item, done: !item.done } : item))
    );
  }

  const doneCount = checklist.filter((c) => c.done).length;

  return (
    <div className="space-y-4">
      {/* Header card */}
      <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-6 space-y-5">
        {/* Top */}
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
            LI
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-neutral-900 text-base">{INTERVIEW_APP.title}</h3>
            <p className="text-sm text-neutral-500 mt-0.5">{INTERVIEW_APP.company} · {INTERVIEW_APP.location}</p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-success-100 text-success-700 border border-success-200 shrink-0">
            Interview
          </span>
        </div>

        {/* Interview details */}
        <div className="bg-primary-50 border border-primary-100 rounded-xl p-4 space-y-3">
          <div className="flex items-center gap-2 mb-1">
            <Video className="w-4 h-4 text-primary-600" />
            <span className="text-sm font-bold text-primary-700">Technical Interview</span>
          </div>
          <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm">
            <div>
              <p className="text-xs text-neutral-400 mb-0.5">Date &amp; Time</p>
              <p className="font-semibold text-neutral-800">Monday, Sep 2 · 10:00 AM</p>
            </div>
            <div>
              <p className="text-xs text-neutral-400 mb-0.5">Format</p>
              <p className="font-semibold text-neutral-800">Video call (Zoom)</p>
            </div>
            <div>
              <p className="text-xs text-neutral-400 mb-0.5">Interviewer</p>
              <p className="font-semibold text-neutral-800">Sarah M., Engineering Lead</p>
            </div>
            <div>
              <p className="text-xs text-neutral-400 mb-0.5">Duration</p>
              <p className="font-semibold text-neutral-800">60 minutes</p>
            </div>
          </div>
        </div>

        {/* Prep checklist */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-bold text-neutral-800">Preparation Checklist</h4>
            <span className="text-xs font-semibold text-primary-600">
              {doneCount}/{checklist.length} done
            </span>
          </div>
          {/* Progress bar */}
          <div className="h-1.5 bg-neutral-100 rounded-full mb-4">
            <div
              className="h-1.5 bg-primary-500 rounded-full transition-all duration-300"
              style={{ width: `${(doneCount / checklist.length) * 100}%` }}
            />
          </div>
          <div className="space-y-2.5">
            {checklist.map((item, i) => (
              <button
                key={i}
                onClick={() => toggle(i)}
                className="flex items-center gap-3 w-full text-left group"
              >
                <div
                  className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
                    item.done
                      ? 'bg-success-500 border-success-500'
                      : 'border-neutral-300 group-hover:border-primary-400'
                  }`}
                >
                  {item.done && (
                    <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
                <span
                  className={`text-sm ${
                    item.done ? 'text-neutral-400 line-through' : 'text-neutral-700'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* CTA */}
        <button
          onClick={() => navigate('/candidate/interview')}
          className="w-full flex items-center justify-center gap-2 py-3 text-sm font-bold rounded-xl bg-primary-600 text-white hover:bg-primary-700 transition-colors"
        >
          <Video className="w-4 h-4" />
          Prepare for Interview
        </button>
      </div>
    </div>
  );
}

// ─── Offers Tab ───────────────────────────────────────────────────────────────

function OffersTab() {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center space-y-4">
      <div className="w-16 h-16 rounded-2xl bg-ai-50 border border-ai-100 flex items-center justify-center">
        <Sparkles className="w-8 h-8 text-ai-500" />
      </div>
      <div>
        <h3 className="text-lg font-bold text-neutral-900">No offers yet</h3>
        <p className="text-sm text-neutral-500 mt-1 max-w-xs mx-auto">
          You have 1 active interview — you&apos;re on the right track! Keep going.
        </p>
      </div>
      <div className="flex items-center gap-2 bg-success-50 border border-success-100 rounded-xl px-4 py-2.5">
        <TrendingUp className="w-4 h-4 text-success-600" />
        <span className="text-sm font-semibold text-success-700">
          Interview at Linear on Sep 2 — stay prepared!
        </span>
      </div>
      <div className="mt-4 w-full max-w-sm bg-white border border-neutral-200 rounded-2xl p-5 shadow-sm text-left">
        <div className="flex items-center gap-2 mb-2">
          <DollarSign className="w-4 h-4 text-success-600" />
          <span className="text-sm font-bold text-neutral-900">When an offer arrives — be ready</span>
        </div>
        <p className="text-xs text-neutral-500 mb-4">Use the AI Offer Analyzer to instantly benchmark any offer against market data and get negotiation tips.</p>
        <button
          onClick={() => navigate('/candidate/offer-analyzer')}
          className="w-full flex items-center justify-center gap-2 py-2.5 bg-success-600 text-white text-sm font-semibold rounded-xl hover:bg-success-700 transition-colors"
        >
          <Sparkles className="w-4 h-4" />
          Open Offer Analyzer
        </button>
      </div>
    </div>
  );
}

// ─── Archived Tab ─────────────────────────────────────────────────────────────

function ArchivedTab() {
  return (
    <div className="space-y-4">
      {ARCHIVED_APPS.map((app) => (
        <div
          key={app.id}
          className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-5 opacity-70"
        >
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-neutral-300 flex items-center justify-center text-white font-bold text-sm shrink-0">
              {getInitials(app.company)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-neutral-600 text-base">{app.title}</h3>
                  <p className="text-sm text-neutral-400 mt-0.5 flex items-center gap-1">
                    {app.company}
                    <span className="text-neutral-300">·</span>
                    <MapPin className="w-3 h-3" />
                    {app.location}
                  </p>
                </div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-error-100 text-error-600 border border-error-200 shrink-0">
                  {app.currentStage}
                </span>
              </div>
              <div className="mt-3 bg-neutral-50 rounded-lg p-3">
                <p className="text-xs text-neutral-500">{app.note}</p>
              </div>
              <div className="mt-3 flex items-center gap-3">
                <span className="text-xs text-neutral-400">Applied {app.appliedDate}</span>
                <span className="text-neutral-200">·</span>
                <MatchBadge score={app.matchScore} />
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Applied by AI Tab ────────────────────────────────────────────────────────

function AiAppsTab({ expandedId, setExpandedId }) {
  return (
    <div className="space-y-4">
      {/* AI summary banner */}
      <div className="bg-ai-50 border border-ai-200 rounded-xl p-4 flex items-start gap-3">
        <Zap className="w-5 h-5 text-ai-600 shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-bold text-ai-700">AI applied to 2 jobs on your behalf</p>
          <p className="text-xs text-ai-600 mt-0.5">
            Each application met your minimum match threshold of 85% and salary requirements.
          </p>
        </div>
      </div>
      {AI_APPS.map((app) => (
        <AppCard
          key={app.id}
          app={app}
          expanded={expandedId === app.id}
          onToggle={() => setExpandedId(expandedId === app.id ? null : app.id)}
        />
      ))}
    </div>
  );
}

// ─── Performance Widget ───────────────────────────────────────────────────────

const FUNNEL = [
  { label: 'Applications', value: 6, pct: null, color: 'bg-primary-500' },
  { label: 'Profile Views', value: 5, pct: '83%', color: 'bg-primary-400' },
  { label: 'Shortlisted', value: 2, pct: '40%', color: 'bg-ai-500' },
  { label: 'Interviews', value: 1, pct: '50%', color: 'bg-success-500' },
  { label: 'Offers', value: 0, pct: '0%', color: 'bg-neutral-300' },
];

function PerformanceWidget() {
  const navigate = useNavigate();
  return (
    <div className="bg-white rounded-2xl border border-neutral-200 p-6 mt-6">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-bold text-neutral-900">Application Performance</h3>
          <span className="text-xs font-bold px-2 py-0.5 bg-warning-100 text-warning-600 rounded-full">
            BETA
          </span>
        </div>
        <button
          onClick={() => navigate('/candidate/ai-apply')}
          className="text-sm font-semibold text-primary-600 hover:text-primary-700 transition-colors flex items-center gap-1"
        >
          See Recommendations
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Funnel metrics */}
      <div className="flex items-end gap-2 overflow-x-auto pb-2">
        {FUNNEL.map((item, i) => (
          <div key={item.label} className="flex items-center gap-2 shrink-0">
            <div className="flex flex-col items-center gap-1.5">
              <span className="text-xl font-bold text-neutral-900">{item.value}</span>
              <div className={`w-full h-2 rounded-full ${item.color} min-w-[48px]`} />
              <span className="text-xs text-neutral-500 text-center whitespace-nowrap">
                {item.label}
              </span>
              {item.pct && (
                <span className="text-xs font-semibold text-neutral-400">{item.pct}</span>
              )}
            </div>
            {i < FUNNEL.length - 1 && (
              <ArrowRight className="w-4 h-4 text-neutral-300 shrink-0 mb-6" />
            )}
          </div>
        ))}
      </div>

      {/* AI insight */}
      <div className="mt-4 bg-ai-50 border border-ai-100 rounded-xl p-3 flex items-start gap-2">
        <Sparkles className="w-4 h-4 text-ai-500 shrink-0 mt-0.5" />
        <p className="text-xs text-ai-700 leading-relaxed">
          Your profile attracts strong recruiter interest (83% view rate), but interview-to-shortlist
          conversion could improve. Consider tailoring your resume for each role.
        </p>
      </div>
    </div>
  );
}

// ─── Page Header ──────────────────────────────────────────────────────────────

const TAB_HEADERS = {
  active: {
    title: 'Active Applications',
    count: 4,
    stats: [
      { label: 'In Progress', value: '4', color: 'text-primary-600' },
      { label: 'Avg. Match', value: '90%', color: 'text-success-600' },
      { label: 'Interviews', value: '1', color: 'text-ai-600' },
      { label: 'AI Applied', value: '1', color: 'text-ai-500' },
    ],
  },
  byMe: {
    title: 'Applied by Me',
    count: 3,
    stats: [
      { label: 'Total', value: '3', color: 'text-primary-600' },
      { label: 'Avg. Match', value: '89%', color: 'text-success-600' },
      { label: 'Response Rate', value: '100%', color: 'text-ai-600' },
    ],
  },
  byAI: {
    title: 'Applied by AI',
    count: 2,
    stats: [
      { label: 'Total', value: '2', color: 'text-ai-600' },
      { label: 'Avg. Confidence', value: '90%', color: 'text-success-600' },
      { label: 'Profile Views', value: '1', color: 'text-primary-600' },
    ],
  },
  interviews: {
    title: 'Upcoming Interviews',
    count: 1,
    stats: [
      { label: 'Scheduled', value: '1', color: 'text-primary-600' },
      { label: 'Next Interview', value: 'Sep 2', color: 'text-success-600' },
      { label: 'Prep Progress', value: '40%', color: 'text-warning-600' },
    ],
  },
  offers: {
    title: 'Offers',
    count: 0,
    stats: [
      { label: 'Total Offers', value: '0', color: 'text-neutral-400' },
      { label: 'Active Interviews', value: '1', color: 'text-primary-600' },
    ],
  },
  archived: {
    title: 'Archived',
    count: 1,
    stats: [
      { label: 'Archived', value: '1', color: 'text-neutral-500' },
      { label: 'Unsuccessful', value: '1', color: 'text-error-500' },
    ],
  },
};

function PageHeader({ tab }) {
  const header = TAB_HEADERS[tab];
  return (
    <div className="mb-6">
      <div className="flex items-baseline gap-3 mb-3">
        <h2 className="text-xl font-bold text-neutral-900">{header.title}</h2>
        <span className="text-sm font-semibold text-neutral-400">
          {header.count} {header.count === 1 ? 'application' : 'applications'}
        </span>
      </div>
      <div className="flex items-center gap-4 flex-wrap">
        {header.stats.map((stat) => (
          <div key={stat.label} className="flex items-center gap-1.5">
            <span className={`text-sm font-bold ${stat.color}`}>{stat.value}</span>
            <span className="text-xs text-neutral-400">{stat.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export function CandidateApplications() {
  const [activeTab, setActiveTab] = useState('active');
  const [expandedId, setExpandedId] = useState(null);

  function toggleExpand(id) {
    setExpandedId((prev) => (prev === id ? null : id));
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Page title */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-neutral-900">Applications</h1>
        <p className="text-sm text-neutral-500 mt-1">
          Track your job applications and AI-assisted progress across every stage.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 flex-wrap mb-6">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setExpandedId(null);
              }}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                isActive
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'bg-white text-neutral-600 border border-neutral-200 hover:border-primary-300 hover:text-primary-600'
              }`}
            >
              {tab.label}
              <span
                className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${
                  isActive
                    ? 'bg-white/25 text-white'
                    : tab.count === 0
                    ? 'bg-neutral-100 text-neutral-300'
                    : 'bg-neutral-100 text-neutral-600'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Per-tab header */}
      <PageHeader tab={activeTab} />

      {/* Tab content */}
      {activeTab === 'active' && (
        <div className="space-y-4">
          {ACTIVE_APPS.map((app) => (
            <AppCard
              key={app.id}
              app={app}
              expanded={expandedId === app.id}
              onToggle={() => toggleExpand(app.id)}
            />
          ))}
        </div>
      )}

      {activeTab === 'byMe' && (
        <div className="space-y-4">
          {ACTIVE_APPS.filter((a) => a.source === 'me').map((app) => (
            <AppCard
              key={app.id}
              app={app}
              expanded={expandedId === app.id}
              onToggle={() => toggleExpand(app.id)}
            />
          ))}
        </div>
      )}

      {activeTab === 'byAI' && (
        <AiAppsTab expandedId={expandedId} setExpandedId={setExpandedId} />
      )}

      {activeTab === 'interviews' && <InterviewsTab />}

      {activeTab === 'offers' && <OffersTab />}

      {activeTab === 'archived' && <ArchivedTab />}

      {/* Performance widget */}
      <PerformanceWidget />
    </div>
  );
}
