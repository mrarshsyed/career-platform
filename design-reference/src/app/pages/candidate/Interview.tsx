import { useState } from 'react';
import {
  Calendar,
  Video,
  MapPin,
  Clock,
  User,
  Sparkles,
  Search,
  ChevronDown,
  ChevronRight,
  BookOpen,
  MessageSquare,
  Building2,
  CheckCircle,
  Play,
  ExternalLink,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

type Tab = 'upcoming' | 'preparation' | 'practice' | 'past';
type InterviewType = 'Technical' | 'Behavioral' | 'System Design' | 'Mixed';
type Difficulty = 'Easy' | 'Medium' | 'Hard';
type Duration = '30 min' | '45 min' | '60 min';
type PracticeMode = 'full' | 'quick';

// ─── Data ─────────────────────────────────────────────────────────────────────

const PREP_GUIDES = [
  { id: 1, title: 'Behavioral Questions (STAR Method)', category: 'Communication', readTime: '15 min read', categoryColor: 'bg-primary-100 text-primary-700' },
  { id: 2, title: 'System Design Interviews', category: 'Technical', readTime: '30 min read', categoryColor: 'bg-ai-100 text-ai-700' },
  { id: 3, title: 'Coding Interview Patterns', category: 'Technical', readTime: '45 min read', categoryColor: 'bg-ai-100 text-ai-700' },
  { id: 4, title: 'Leadership & Management Q&A', category: 'Leadership', readTime: '20 min read', categoryColor: 'bg-secondary-100 text-secondary-700' },
  { id: 5, title: 'Salary Negotiation Tactics', category: 'Career', readTime: '10 min read', categoryColor: 'bg-success-100 text-success-700' },
  { id: 6, title: 'Questions to Ask Your Interviewer', category: 'General', readTime: '8 min read', categoryColor: 'bg-neutral-100 text-neutral-600' },
];

const PRACTICE_QUESTIONS = [
  {
    id: 1,
    question: 'Walk me through designing a high-scale notification system.',
    tip: 'Focus on message queues (Kafka/SQS), fan-out patterns, and idempotency. Discuss trade-offs between push vs pull, and touch on delivery guarantees and rate limiting at scale.',
  },
  {
    id: 2,
    question: 'How do you approach technical decisions when the team disagrees?',
    tip: 'Highlight structured decision-making: present data, run RFC (Request for Comment) docs, time-box discussions, and use a DACI framework. Emphasize psychological safety and async input.',
  },
  {
    id: 3,
    question: 'Tell me about a time you improved system reliability significantly.',
    tip: 'Use STAR method. Quantify: "reduced p99 latency from 2s to 180ms" or "improved uptime from 99.5% to 99.98%." Mention observability improvements, runbook creation, and post-mortems.',
  },
  {
    id: 4,
    question: 'How do you balance technical debt with feature velocity?',
    tip: 'Discuss the concept of "tech debt budget" (e.g., 20% sprint capacity), visualizing debt as risk, and getting buy-in from product by tying debt reduction to business outcomes.',
  },
  {
    id: 5,
    question: 'Describe your experience with distributed systems at scale.',
    tip: 'Mention CAP theorem trade-offs, eventual consistency, service mesh, circuit breakers, and observability. Give concrete examples: "10M+ daily active users", "sub-100ms p95 latency".',
  },
];

const PAST_SESSIONS = [
  { id: 1, type: 'Technical Practice', role: 'Principal Engineer', date: 'Jan 18', duration: '45 min', score: 78 },
  { id: 2, type: 'Behavioral Practice', role: 'Staff Engineer', date: 'Jan 15', duration: '30 min', score: 84 },
];

const PAST_INTERVIEWS = [
  {
    id: 1,
    role: 'Staff Engineer',
    company: 'Shopify',
    date: 'Jan 18, 2026',
    stage: 'Final Round',
    stageColor: 'bg-primary-100 text-primary-700',
    outcome: 'Reached final round',
    outcomeColor: 'bg-success-100 text-success-700',
    notes: 'Strong technical performance, feedback pending.',
    initial: 'S',
    avatarBg: '#96BF48',
  },
  {
    id: 2,
    role: 'Senior Engineer',
    company: 'Figma',
    date: 'Jan 5, 2026',
    stage: 'Technical Screen',
    stageColor: 'bg-ai-100 text-ai-700',
    outcome: 'Passed',
    outcomeColor: 'bg-success-100 text-success-700',
    notes: 'Progressed to next round.',
    initial: 'F',
    avatarBg: '#F24E1E',
  },
  {
    id: 3,
    role: 'Frontend Engineer',
    company: 'Notion',
    date: 'Dec 10, 2025',
    stage: 'First Round',
    stageColor: 'bg-neutral-100 text-neutral-600',
    outcome: 'Position filled',
    outcomeColor: 'bg-neutral-100 text-neutral-500',
    notes: 'Strong candidate, role went internal.',
    initial: 'N',
    avatarBg: '#000000',
  },
];

// ─── Sub-components ────────────────────────────────────────────────────────────

function TabBar({
  active,
  onChange,
}: {
  active: Tab;
  onChange: (t: Tab) => void;
}) {
  const tabs: { id: Tab; label: string }[] = [
    { id: 'upcoming', label: 'Upcoming' },
    { id: 'preparation', label: 'Preparation' },
    { id: 'practice', label: 'AI Practice' },
    { id: 'past', label: 'Past Interviews' },
  ];

  return (
    <div className="flex items-center gap-1 border-b border-neutral-200 mb-8">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors -mb-px ${
            active === tab.id
              ? 'border-primary-600 text-primary-700'
              : 'border-transparent text-neutral-500 hover:text-neutral-700'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

// ─── Upcoming Tab ─────────────────────────────────────────────────────────────

function UpcomingTab({ onPrep }: { onPrep: () => void }) {
  return (
    <div className="space-y-6">
      {/* Interview Card */}
      <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm p-6 space-y-5">
        {/* Top row: badges + date */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-warning-100 text-warning-700">
              Tomorrow
            </span>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-primary-100 text-primary-700">
              Technical Interview
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-sm text-neutral-500">
            <Calendar className="w-4 h-4" />
            <span>Jan 22, 2026</span>
          </div>
        </div>

        {/* Role + company */}
        <div>
          <h2 className="text-xl font-semibold text-neutral-900">Principal Engineer</h2>
          <div className="flex items-center gap-4 mt-1.5 text-sm text-neutral-500">
            <div className="flex items-center gap-1.5">
              <Building2 className="w-4 h-4" />
              <span>Vercel</span>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4" />
              <span>Video Call</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              <span>2:00 PM – 3:00 PM PST</span>
            </div>
          </div>
        </div>

        {/* Interviewer */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-400 to-secondary-500 flex items-center justify-center">
            <span className="text-xs font-bold text-white">AT</span>
          </div>
          <div>
            <p className="text-sm font-medium text-neutral-900">Alex Thompson</p>
            <p className="text-xs text-neutral-500">Engineering Director</p>
          </div>
          <User className="w-4 h-4 text-neutral-400 ml-auto" />
        </div>

        {/* CTA buttons */}
        <div className="flex items-center gap-3 flex-wrap">
          <button className="flex items-center gap-2 px-5 py-2.5 bg-primary-600 text-white text-sm font-semibold rounded-lg hover:bg-primary-700 transition-colors">
            <Video className="w-4 h-4" />
            Join Meeting
          </button>
          <button
            onClick={onPrep}
            className="flex items-center gap-2 px-5 py-2.5 border border-neutral-200 text-neutral-700 text-sm font-semibold rounded-lg hover:bg-neutral-50 transition-colors"
          >
            Prepare Now
          </button>
        </div>

        {/* Add to calendar */}
        <div className="pt-1 border-t border-neutral-100">
          <button className="flex items-center gap-1.5 text-sm text-primary-600 hover:text-primary-700 transition-colors">
            <Calendar className="w-4 h-4" />
            Add to Calendar
          </button>
        </div>
      </div>

      {/* Prep quick actions */}
      <div>
        <h3 className="text-sm font-semibold text-neutral-700 mb-3">Quick Preparation</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-primary-50 rounded-xl p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary-100 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-primary-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-neutral-900">Review the JD</p>
              <p className="text-xs text-neutral-500 mt-0.5">Principal Engineer at Vercel</p>
              <button className="mt-2 text-xs font-semibold text-primary-600 hover:text-primary-700 flex items-center gap-1 transition-colors">
                Open <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="bg-ai-50 rounded-xl p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-ai-100 flex items-center justify-center shrink-0">
              <MessageSquare className="w-5 h-5 text-ai-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-neutral-900">Common Questions</p>
              <p className="text-xs text-neutral-500 mt-0.5">Role-specific practice sets</p>
              <button className="mt-2 text-xs font-semibold text-ai-600 hover:text-ai-700 flex items-center gap-1 transition-colors">
                Practice <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          <div className="bg-secondary-50 rounded-xl p-4 flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-secondary-100 flex items-center justify-center shrink-0">
              <Search className="w-5 h-5 text-secondary-600" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-neutral-900">Company Research</p>
              <p className="text-xs text-neutral-500 mt-0.5">Vercel news, culture, tech</p>
              <button className="mt-2 text-xs font-semibold text-secondary-600 hover:text-secondary-700 flex items-center gap-1 transition-colors">
                Research <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Last interview reminder */}
      <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 flex items-start gap-3">
        <div className="w-8 h-8 rounded-full bg-neutral-200 flex items-center justify-center shrink-0">
          <CheckCircle className="w-4 h-4 text-neutral-500" />
        </div>
        <p className="text-sm text-neutral-600">
          Your last interview was for{' '}
          <span className="font-semibold text-neutral-900">Staff Engineer at Shopify</span> on Jan 18.
          You reached the final round.
        </p>
      </div>
    </div>
  );
}

// ─── Preparation Tab ──────────────────────────────────────────────────────────

function PreparationTab() {
  const [search, setSearch] = useState('');
  const [openQuestion, setOpenQuestion] = useState<number | null>(null);

  const filtered = PREP_GUIDES.filter(
    (g) =>
      g.title.toLowerCase().includes(search.toLowerCase()) ||
      g.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* Section header + search */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-lg font-bold text-neutral-900">Interview Preparation Guides</h2>
          <p className="text-sm text-neutral-500 mt-0.5">Deep-dive resources for every interview format.</p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Search guides…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 pr-4 py-2 text-sm border border-neutral-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 w-56"
          />
        </div>
      </div>

      {/* Guide cards grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((guide) => (
          <div
            key={guide.id}
            className="bg-white rounded-xl border border-neutral-200 shadow-sm p-5 flex items-start gap-4 hover:shadow-md transition-shadow"
          >
            <div className="w-10 h-10 rounded-lg bg-neutral-50 border border-neutral-100 flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5 text-neutral-500" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-sm font-semibold text-neutral-900 leading-snug">{guide.title}</h3>
              <div className="flex items-center gap-2 mt-1.5">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${guide.categoryColor}`}>
                  {guide.category}
                </span>
                <span className="text-xs text-neutral-400">{guide.readTime}</span>
              </div>
              <button className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-primary-600 hover:text-primary-700 transition-colors">
                Start Reading <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="col-span-2 text-center py-12 text-neutral-400 text-sm">
            No guides match your search.
          </div>
        )}
      </div>

      {/* AI Personalized Prep */}
      <div className="bg-ai-50 border border-ai-200 rounded-2xl p-6">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-9 h-9 rounded-lg bg-ai-100 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-ai-600" />
          </div>
          <div>
            <h3 className="text-base font-bold text-neutral-900">Personalized Prep for Your Upcoming Interview</h3>
            <p className="text-sm text-neutral-500 mt-0.5">
              AI suggests focusing on:{' '}
              <span className="font-semibold text-ai-700">System Design and Leadership</span>{' '}
              based on your Principal Engineer role at Vercel.
            </p>
          </div>
        </div>

        <button className="flex items-center gap-2 px-4 py-2 bg-ai-600 text-white text-sm font-semibold rounded-lg hover:bg-ai-700 transition-colors mb-5">
          <Sparkles className="w-4 h-4" />
          Generate Personalized Questions
        </button>

        {/* Practice questions accordion */}
        <div className="space-y-2">
          {PRACTICE_QUESTIONS.map((q) => (
            <div key={q.id} className="bg-white rounded-xl border border-ai-100 overflow-hidden">
              <button
                onClick={() => setOpenQuestion(openQuestion === q.id ? null : q.id)}
                className="w-full flex items-center justify-between gap-3 p-4 text-left hover:bg-neutral-50 transition-colors"
              >
                <span className="text-sm font-medium text-neutral-800">{q.question}</span>
                <ChevronDown
                  className={`w-4 h-4 text-neutral-400 shrink-0 transition-transform ${
                    openQuestion === q.id ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openQuestion === q.id && (
                <div className="px-4 pb-4 border-t border-neutral-100">
                  <p className="text-sm text-neutral-600 pt-3 leading-relaxed">
                    <span className="font-semibold text-ai-700">Tip: </span>
                    {q.tip}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── AI Practice Tab ──────────────────────────────────────────────────────────

function PracticeTab() {
  const [interviewType, setInterviewType] = useState<InterviewType>('Mixed');
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [duration, setDuration] = useState<Duration>('45 min');
  const [mode, setMode] = useState<PracticeMode>('full');

  const types: InterviewType[] = ['Technical', 'Behavioral', 'System Design', 'Mixed'];
  const difficulties: Difficulty[] = ['Easy', 'Medium', 'Hard'];
  const durations: Duration[] = ['30 min', '45 min', '60 min'];

  return (
    <div className="space-y-6">
      {/* Header card */}
      <div className="bg-ai-50 border border-ai-200 rounded-2xl p-6 flex items-start gap-4">
        <div className="w-10 h-10 rounded-xl bg-ai-100 flex items-center justify-center shrink-0">
          <Sparkles className="w-6 h-6 text-ai-600" />
        </div>
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-lg font-bold text-neutral-900">AI Practice Interview</h2>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-ai-200 text-ai-700">Beta</span>
          </div>
          <p className="text-sm text-neutral-600">
            Practice with AI-powered mock interviews tailored to your target role.
          </p>
        </div>
      </div>

      {/* Setup form */}
      <div className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-6">
        {/* Target job */}
        <div>
          <label className="block text-sm font-semibold text-neutral-700 mb-1.5">
            Target Job
          </label>
          <div className="relative">
            <select className="w-full appearance-none pl-4 pr-10 py-2.5 text-sm border border-neutral-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-neutral-900">
              <option>Principal Engineer at Vercel</option>
              <option>Staff Engineer at Shopify</option>
              <option>Senior Engineer at Figma</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 pointer-events-none" />
          </div>
        </div>

        {/* Interview type chips */}
        <div>
          <label className="block text-sm font-semibold text-neutral-700 mb-2">
            Interview Type
          </label>
          <div className="flex items-center gap-2 flex-wrap">
            {types.map((t) => (
              <button
                key={t}
                onClick={() => setInterviewType(t)}
                className={`px-3.5 py-1.5 text-sm font-medium rounded-full border transition-colors ${
                  interviewType === t
                    ? 'bg-primary-600 text-white border-primary-600'
                    : 'bg-white text-neutral-600 border-neutral-200 hover:border-primary-300 hover:text-primary-600'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Difficulty chips */}
        <div>
          <label className="block text-sm font-semibold text-neutral-700 mb-2">
            Difficulty
          </label>
          <div className="flex items-center gap-2">
            {difficulties.map((d) => (
              <button
                key={d}
                onClick={() => setDifficulty(d)}
                className={`px-3.5 py-1.5 text-sm font-medium rounded-full border transition-colors ${
                  difficulty === d
                    ? 'bg-primary-600 text-white border-primary-600'
                    : 'bg-white text-neutral-600 border-neutral-200 hover:border-primary-300 hover:text-primary-600'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {/* Duration chips */}
        <div>
          <label className="block text-sm font-semibold text-neutral-700 mb-2">
            Duration
          </label>
          <div className="flex items-center gap-2">
            {durations.map((d) => (
              <button
                key={d}
                onClick={() => setDuration(d)}
                className={`px-3.5 py-1.5 text-sm font-medium rounded-full border transition-colors ${
                  duration === d
                    ? 'bg-primary-600 text-white border-primary-600'
                    : 'bg-white text-neutral-600 border-neutral-200 hover:border-primary-300 hover:text-primary-600'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {/* Practice mode radio cards */}
        <div>
          <label className="block text-sm font-semibold text-neutral-700 mb-2">
            Practice Mode
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={() => setMode('full')}
              className={`p-4 rounded-xl border text-left transition-all ${
                mode === 'full'
                  ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-500'
                  : 'border-neutral-200 bg-white hover:border-primary-300'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <div
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                    mode === 'full' ? 'border-primary-600' : 'border-neutral-300'
                  }`}
                >
                  {mode === 'full' && <div className="w-2 h-2 rounded-full bg-primary-600" />}
                </div>
                <span className="text-sm font-semibold text-neutral-900">Full Interview</span>
              </div>
              <p className="text-xs text-neutral-500 pl-6">Complete mock interview with structured rounds and feedback report.</p>
            </button>

            <button
              onClick={() => setMode('quick')}
              className={`p-4 rounded-xl border text-left transition-all ${
                mode === 'quick'
                  ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-500'
                  : 'border-neutral-200 bg-white hover:border-primary-300'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <div
                  className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                    mode === 'quick' ? 'border-primary-600' : 'border-neutral-300'
                  }`}
                >
                  {mode === 'quick' && <div className="w-2 h-2 rounded-full bg-primary-600" />}
                </div>
                <span className="text-sm font-semibold text-neutral-900">Quick Questions</span>
              </div>
              <p className="text-xs text-neutral-500 pl-6">Practice individual questions with instant AI feedback.</p>
            </button>
          </div>
        </div>

        {/* Start button */}
        <button className="w-full flex items-center justify-center gap-2 py-3.5 bg-ai-600 text-white text-sm font-bold rounded-xl hover:bg-ai-700 transition-colors">
          <Sparkles className="w-5 h-5" />
          Start AI Practice Interview
        </button>

        {/* Disclaimer */}
        <p className="text-xs text-neutral-400 text-center">
          AI interviews simulate realistic questions based on your target role and profile.
          Performance is not stored or shared.
        </p>
      </div>

      {/* Past practice sessions */}
      <div>
        <h3 className="text-sm font-semibold text-neutral-700 mb-3">Past Practice Sessions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {PAST_SESSIONS.map((session) => (
            <div
              key={session.id}
              className="bg-white border border-neutral-200 rounded-xl p-4 flex items-center gap-4"
            >
              <div className="w-10 h-10 rounded-lg bg-ai-50 flex items-center justify-center shrink-0">
                <Play className="w-5 h-5 text-ai-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-neutral-900">{session.type}</p>
                <p className="text-xs text-neutral-500 mt-0.5">
                  {session.role} · {session.date} · {session.duration}
                </p>
              </div>
              <div className="text-right">
                <span
                  className={`text-sm font-bold ${
                    session.score >= 80 ? 'text-success-600' : 'text-warning-600'
                  }`}
                >
                  {session.score}%
                </span>
                <p className="text-xs text-neutral-400 mt-0.5">Score</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Past Interviews Tab ──────────────────────────────────────────────────────

function PastInterviewsTab() {
  const [openNotes, setOpenNotes] = useState<number | null>(null);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-neutral-900">Interview History</h2>
        <p className="text-sm text-neutral-500 mt-0.5">A timeline of your past interview activity.</p>
      </div>

      <div className="relative">
        {/* Timeline line */}
        <div className="absolute left-[22px] top-8 bottom-8 w-px bg-neutral-200" />

        <div className="space-y-4">
          {PAST_INTERVIEWS.map((interview, idx) => (
            <div key={interview.id} className="flex gap-4">
              {/* Timeline dot */}
              <div className="relative flex flex-col items-center">
                <div
                  className="w-11 h-11 rounded-full flex items-center justify-center text-white font-bold text-base shrink-0 z-10 border-2 border-white"
                  style={{ background: interview.avatarBg }}
                >
                  {interview.initial}
                </div>
              </div>

              {/* Card */}
              <div className="flex-1 bg-white rounded-xl border border-neutral-200 shadow-sm p-5 space-y-3">
                {/* Header */}
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <h3 className="text-base font-semibold text-neutral-900">{interview.role}</h3>
                    <p className="text-sm text-neutral-500 mt-0.5">
                      {interview.company} · {interview.date}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${interview.stageColor}`}>
                      {interview.stage}
                    </span>
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${interview.outcomeColor}`}>
                      {interview.outcome}
                    </span>
                  </div>
                </div>

                {/* Notes accordion */}
                <div className="border-t border-neutral-100 pt-3">
                  <button
                    onClick={() => setOpenNotes(openNotes === idx ? null : idx)}
                    className="flex items-center gap-1.5 text-xs font-semibold text-neutral-500 hover:text-neutral-700 transition-colors"
                  >
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${openNotes === idx ? 'rotate-180' : ''}`}
                    />
                    Recruiter Notes
                  </button>
                  {openNotes === idx && (
                    <p className="mt-2 text-sm text-neutral-600 bg-neutral-50 rounded-lg px-3 py-2.5">
                      {interview.notes}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main Export ──────────────────────────────────────────────────────────────

export function CandidateInterview() {
  const [activeTab, setActiveTab] = useState<Tab>('upcoming');

  const handlePrepNav = () => setActiveTab('preparation');

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Page header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-neutral-900">Interview</h1>
        <p className="mt-1 text-neutral-500 text-sm">Prepare, practice, and ace your interviews.</p>
      </div>

      <TabBar active={activeTab} onChange={setActiveTab} />

      {activeTab === 'upcoming' && <UpcomingTab onPrep={handlePrepNav} />}
      {activeTab === 'preparation' && <PreparationTab />}
      {activeTab === 'practice' && <PracticeTab />}
      {activeTab === 'past' && <PastInterviewsTab />}
    </div>
  );
}
